import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

const assign = vi.fn()

function response(config: InternalAxiosRequestConfig, status = 200, transportStatus = status) {
  return { config, status: transportStatus, statusText: '', headers: {}, data: { status } }
}

function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError('Unauthorized', undefined, config, undefined, response(config, 401))
}

function sameOriginTabs({ persistAuthState = true } = {}) {
  const channels: TestBroadcastChannel[] = []
  const deliveries: Array<() => void> = []
  const values = new Map<string, string>()
  let lock = Promise.resolve()
  const request = vi.fn(<T>(_name: string, run: () => Promise<T>) => {
    const result = lock.then(run)
    lock = result.then(() => {}, () => {})
    return result
  })

  class TestBroadcastChannel extends EventTarget {
    constructor(readonly name: string) {
      super()
      channels.push(this)
    }

    postMessage(data: unknown) {
      for (const recipient of channels) {
        if (recipient !== this && recipient.name === this.name) {
          deliveries.push(() => recipient.dispatchEvent(new MessageEvent('message', { data })))
        }
      }
    }
  }

  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (!persistAuthState) throw new Error('Storage is unavailable')
      values.set(key, value)
    },
  }

  async function open(pathname: string) {
    vi.resetModules()
    const location = { pathname, assign: vi.fn(), reload: vi.fn() }
    const navigator = { locks: { request } }
    vi.stubGlobal('navigator', navigator)
    vi.stubGlobal('localStorage', storage)
    vi.stubGlobal('BroadcastChannel', TestBroadcastChannel)
    vi.stubGlobal('window', { location, navigator, localStorage: storage, BroadcastChannel: TestBroadcastChannel })
    const { apiProxy, broadcastAuth } = await import('@/lib/api')
    const { useUserStore } = await import('@/shared/stores/use-user-store')
    useUserStore.getState().setUser({ id: 'old-account' })
    useUserStore.getState().setPermissions(['*'])
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => response(config))
    apiProxy.defaults.adapter = adapter
    return { apiProxy, broadcastAuth, useUserStore, adapter, location }
  }

  function deliverMessages() {
    for (const deliver of deliveries.splice(0)) deliver()
  }

  return { open, deliverMessages, request }
}

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('window', { location: { pathname: '/en/event-timeline', assign } })
})

afterEach(() => vi.unstubAllGlobals())

describe('client session recovery', () => {
  it('clears local state immediately and runs one quiet logout for concurrent callers', async () => {
    const { apiProxy, clientLogout } = await import('@/lib/api')
    const { useUserStore } = await import('@/shared/stores/use-user-store')
    useUserStore.getState().setUser({ id: 'member' })
    useUserStore.getState().setPermissions(['*'])
    useUserStore.getState().setNavbar(['event-timeline'])
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw unauthorized(config)
    })
    apiProxy.defaults.adapter = adapter

    const first = clientLogout()
    const second = clientLogout()
    expect(useUserStore.getState()).toEqual(useUserStore.getInitialState())
    await Promise.all([first, second])

    expect(adapter.mock.calls.map(([config]) => config.url)).toEqual(['/auth/logout', '/clear-cookies'])
    expect(toast.error).not.toHaveBeenCalled()
    expect(assign).toHaveBeenCalledExactlyOnceWith('/en/login')
  })

  it('shares one refresh across reads and mutations and retries each request with its payload', async () => {
    const { apiProxy } = await import('@/lib/api')
    let refreshed = false
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      if (config.url === '/auth/refresh-token') {
        refreshed = true
        return response(config)
      }
      if (!refreshed) throw unauthorized(config)
      return response(config)
    })
    apiProxy.defaults.adapter = adapter

    await Promise.all([
      apiProxy.get('/users/me'),
      apiProxy.post('/events', { title: 'Created' }),
      apiProxy.put('/events/1', { title: 'Updated' }),
      apiProxy.patch('/events/2', { title: 'Renamed' }),
      apiProxy.delete('/events/3'),
    ])

    const calls = adapter.mock.calls.map(([config]) => [config.method, config.url, config.data])
    expect(calls.filter(([, url]) => url === '/auth/refresh-token')).toHaveLength(1)
    expect(calls.filter(([, url]) => url !== '/auth/refresh-token').slice(0, 5)).toEqual(calls.slice(-5))
    expect(assign).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('leaves a rejected login envelope to the login form without refreshing or logging out', async () => {
    const { apiProxy } = await import('@/lib/api')
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
      ...response(config, 401, 200), data: { status: 401, error_code: 'WRONG_PASSWORD' },
    }))
    apiProxy.defaults.adapter = adapter
    const quiet = { _skipToast: true } as object

    await expect(apiProxy.post('/auth/login', {}, quiet)).rejects.toMatchObject({
      response: { status: 401, data: { error_code: 'WRONG_PASSWORD' } },
    })
    expect(adapter).toHaveBeenCalledOnce()
    expect(assign).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it.each([true, false])('logs out when refresh fails or a retried mutation still returns 401 (refresh succeeds: %s)', async (refreshSucceeds) => {
    const { apiProxy } = await import('@/lib/api')
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      if (config.url === '/auth/refresh-token') {
        if (refreshSucceeds) return response(config)
        throw unauthorized(config)
      }
      if (config.url === '/auth/logout' || config.url === '/clear-cookies') return response(config)
      return response(config, 401, 200)
    })
    apiProxy.defaults.adapter = adapter

    await expect(apiProxy.patch('/events/1')).rejects.toMatchObject({ response: { status: 401 } })
    await vi.waitFor(() => expect(assign).toHaveBeenCalledExactlyOnceWith('/en/login'))
    expect(adapter.mock.calls.map(([config]) => config.url)).toEqual([
      '/events/1', '/auth/refresh-token', ...(refreshSucceeds ? ['/events/1'] : []), '/auth/logout', '/clear-cookies',
    ])
    expect(toast.error).not.toHaveBeenCalled()
  })
})

describe('cross-tab sessions', () => {
  it('uses a successful refresh broadcast when the receiving tab cannot read a shared timestamp', async () => {
    const browser = sameOriginTabs({ persistAuthState: false })
    const first = await browser.open('/en/event-timeline')
    const second = await browser.open('/vi/event-timeline')
    const deliverUnauthorized = Promise.withResolvers<void>()
    second.adapter.mockImplementationOnce(async (config) => {
      await deliverUnauthorized.promise
      throw unauthorized(config)
    })

    const pending = second.apiProxy.get('/events')
    await vi.waitFor(() => expect(second.adapter).toHaveBeenCalledOnce())

    first.adapter.mockImplementationOnce(async (config) => { throw unauthorized(config) })
    await first.apiProxy.get('/users/me')
    browser.deliverMessages()
    deliverUnauthorized.resolve()

    await expect(pending).resolves.toMatchObject({ status: 200 })
    expect(second.adapter.mock.calls.map(([config]) => config.url)).toEqual(['/events', '/events'])
  })

  it.each([true, false])('shares one rotation across tabs even before delivery (refresh succeeds: %s)', async (succeeds) => {
    const browser = sameOriginTabs()
    const first = await browser.open('/en/event-timeline')
    const second = await browser.open('/vi/event-timeline')
    const initialRequests = new Set<string>()
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      const path = config.url ?? ''
      if (path === '/auth/logout' || path === '/clear-cookies') return response(config)
      if (path === '/auth/refresh-token') {
        if (succeeds && !initialRequests.has(path)) {
          initialRequests.add(path)
          return response(config)
        }
        throw unauthorized(config)
      }
      if (initialRequests.has(path)) return response(config)
      initialRequests.add(path)
      throw unauthorized(config)
    })
    first.apiProxy.defaults.adapter = adapter
    second.apiProxy.defaults.adapter = adapter

    const results = await Promise.allSettled([first.apiProxy.get('/users/me'), second.apiProxy.put('/events/1')])
    const paths = adapter.mock.calls.map(([config]) => config.url)
    expect(paths.filter((path) => path === '/auth/refresh-token')).toHaveLength(1)
    expect(browser.request).toHaveBeenCalledWith('family-app-auth-refresh', expect.any(Function))

    if (succeeds) {
      expect(results.map((result) => result.status)).toEqual(['fulfilled', 'fulfilled'])
      expect(paths.filter((path) => path === '/users/me' || path === '/events/1')).toHaveLength(4)
      expect(first.location.assign).not.toHaveBeenCalled()
      expect(second.location.assign).not.toHaveBeenCalled()
    } else {
      expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected'])
      await vi.waitFor(() => expect(first.location.assign).toHaveBeenCalledExactlyOnceWith('/en/login'))
      expect(paths.filter((path) => path === '/auth/logout')).toHaveLength(1)
      expect(second.location.assign).toHaveBeenCalledExactlyOnceWith('/vi/login')
    }
    browser.deliverMessages()
  })

  it.each(['REFRESH_FAILURE', 'LOGOUT'] as const)('handles %s without making another logout request', async (type) => {
    const browser = sameOriginTabs()
    const sender = await browser.open('/en/event-timeline')
    const receiver = await browser.open('/vi/event-timeline')

    sender.broadcastAuth({ type })
    browser.deliverMessages()

    expect(receiver.useUserStore.getState()).toEqual(receiver.useUserStore.getInitialState())
    expect(receiver.location.assign).toHaveBeenCalledExactlyOnceWith('/vi/login')
    expect(receiver.adapter).not.toHaveBeenCalled()
  })

  it('takes another login tab to the dashboard and resets and reloads a private tab', async () => {
    const browser = sameOriginTabs()
    const login = await browser.open('/en/login')
    const privatePage = await browser.open('/vi/event-timeline')
    const sender = await browser.open('/vi/login')

    sender.broadcastAuth({ type: 'LOGIN' })
    browser.deliverMessages()

    expect(login.location.assign).toHaveBeenCalledExactlyOnceWith('/en/dashboards')
    expect(privatePage.useUserStore.getState()).toEqual(privatePage.useUserStore.getInitialState())
    expect(privatePage.location.reload).toHaveBeenCalledOnce()
    expect(privatePage.adapter).not.toHaveBeenCalled()
  })

  it('discards a stale write when the active account changes before the 401 arrives', async () => {
    const browser = sameOriginTabs()
    const oldAccount = await browser.open('/en/event-timeline')
    const sender = await browser.open('/vi/login')
    const deliverUnauthorized = Promise.withResolvers<void>()
    oldAccount.adapter.mockImplementationOnce(async (config) => {
      await deliverUnauthorized.promise
      throw unauthorized(config)
    })

    const rejected = expect(oldAccount.apiProxy.put('/events/1')).rejects.toMatchObject({ response: { status: 401 } })
    await vi.waitFor(() => expect(oldAccount.adapter).toHaveBeenCalledOnce())
    sender.broadcastAuth({ type: 'LOGIN' })
    deliverUnauthorized.resolve()
    await rejected
    browser.deliverMessages()

    expect(oldAccount.adapter).toHaveBeenCalledOnce()
    expect(oldAccount.useUserStore.getState()).toEqual(oldAccount.useUserStore.getInitialState())
    expect(oldAccount.location.reload).toHaveBeenCalledOnce()
  })
})
