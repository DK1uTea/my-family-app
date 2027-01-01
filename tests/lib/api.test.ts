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
