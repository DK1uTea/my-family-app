import type { AxiosInstance, AxiosRequestConfig } from 'axios'
import { readAuthState, writeAuthState, type AuthMessage, type SessionChange } from '@/lib/api-auth-state'
import { useUserStore } from '@/shared/stores/use-user-store'

export type RetriableRequest = AxiosRequestConfig & { _retry?: boolean; _startedAt?: number }

const quiet = { _skipToast: true } as AxiosRequestConfig

export async function withAuthLock<T>(run: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  return locks?.request('family-app-auth-refresh', run) ?? run()
}

export function createApiAuth(api: AxiosInstance) {
  const browser = typeof window === 'undefined' ? undefined : window
  const channel = browser?.BroadcastChannel ? new browser.BroadcastChannel('auth') : null
  let refreshQueue: Promise<boolean> | undefined
  let logoutInProgress: Promise<void> | undefined
  let sessionEnded = false
  let lastRefreshedAt = 0
  let sessionRevision = readAuthState(browser).change?.revision ?? 0

  function redirectToLogin() {
    if (!browser) return
    const locale = browser.location.pathname.split('/')[1] || 'vi'
    browser.location.assign(`/${locale}/login`)
  }

  function broadcastAuth(message: AuthMessage) {
    // Record the result before releasing the lock because channel delivery is asynchronous.
    const state = readAuthState(browser)
    if (message.type === 'REFRESH_SUCCESS') {
      lastRefreshedAt = message.at
      writeAuthState(browser, { ...state, refreshedAt: message.at })
    } else {
      lastRefreshedAt = 0
      const revision = (state.change?.revision ?? 0) + 1
      if (writeAuthState(browser, { change: { type: message.type, revision } })) {
        sessionRevision = revision
      }
    }
    channel?.postMessage(message)
  }

  function endSession() {
    sessionEnded = true
    useUserStore.getState().reset()
  }

  function handleSessionChange(type: SessionChange) {
    if (type === 'LOGIN' && browser) {
      endSession()
      const pathname = browser.location.pathname.replace(/\/$/, '')
      const locale = pathname.split('/')[1] || 'vi'
      if (pathname === `/${locale}/login`) {
        browser.location.assign(`/${locale}/dashboards`)
      } else {
        browser.location.reload()
      }
    } else if (!sessionEnded) {
      endSession()
      redirectToLogin()
    }
  }

  function applySharedChange(change = readAuthState(browser).change) {
    if (!change || sessionRevision === change.revision) return
    sessionRevision = change.revision
    handleSessionChange(change.type)
  }

  function isSessionEnded() {
    applySharedChange()
    return sessionEnded
  }

  channel?.addEventListener('message', (event: MessageEvent<AuthMessage>) => {
    const message = event.data
    if (message?.type === 'REFRESH_SUCCESS') {
      if (Number.isFinite(message.at)) lastRefreshedAt = Math.max(lastRefreshedAt, message.at)
    } else if (message?.type === 'LOGIN' || message?.type === 'LOGOUT' || message?.type === 'REFRESH_FAILURE') {
      const change = readAuthState(browser).change
      if (change) applySharedChange(change)
      else handleSessionChange(message.type)
    }
  })

  async function clearSession(type: 'LOGOUT' | 'REFRESH_FAILURE') {
    await api.post('/auth/logout', {}, quiet).catch(() => {})
    await api.put('/clear-cookies', {}, quiet).catch(() => {})
    broadcastAuth({ type })
    redirectToLogin()
  }

  async function finishLogout(revision: number) {
    await refreshQueue
    await withAuthLock(async () => {
      applySharedChange()
      if (revision === sessionRevision) await clearSession('LOGOUT')
    })
  }

  function clientLogout() {
    if (logoutInProgress) return logoutInProgress
    if (isSessionEnded()) return Promise.resolve()
    endSession()
    logoutInProgress = finishLogout(sessionRevision)
    return logoutInProgress
  }

  async function refreshSession(startedAt: number) {
    if (isSessionEnded()) return false

    const { refreshedAt = 0 } = readAuthState(browser)
    lastRefreshedAt = Math.max(lastRefreshedAt, refreshedAt)
    if (lastRefreshedAt >= startedAt) return true

    const refreshed = await api.post('/auth/refresh-token', undefined, quiet)
      .then((response) => response.status === 200, () => false)
    if (isSessionEnded()) return false

    if (refreshed) {
      broadcastAuth({ type: 'REFRESH_SUCCESS', at: Date.now() })
    } else {
      endSession()
      await clearSession('REFRESH_FAILURE')
    }
    return refreshed
  }

  function canRefresh(config: AxiosRequestConfig) {
    const path = config.url?.split('?')[0]
    return !!path && path !== '/clear-cookies' &&
      (!path.startsWith('/auth/') || path === '/auth/socket-token')
  }

  async function recoverUnauthorized(request: RetriableRequest, error: unknown) {
    if (isSessionEnded()) throw error
    if (!request._retry) {
      request._retry = true
      const startedAt = request._startedAt ?? Date.now()
      refreshQueue ??= withAuthLock(() => refreshSession(startedAt))
        .finally(() => { refreshQueue = undefined })
      const refreshed = await refreshQueue
      if (refreshed && !isSessionEnded()) return api(request)
    }

    void clientLogout()
    throw error
  }

  return { canRefresh, recoverUnauthorized, broadcastAuth, clientLogout, isSessionEnded }
}
