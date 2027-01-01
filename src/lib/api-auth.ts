import type { AxiosInstance, AxiosRequestConfig } from 'axios'
import { useUserStore } from '@/shared/stores/use-user-store'

type AuthMessage = { type: 'REFRESH_SUCCESS' | 'REFRESH_FAILURE' | 'LOGOUT' }
type RetriableRequest = AxiosRequestConfig & { _retry?: boolean }

const quiet = { _skipToast: true } as AxiosRequestConfig

function redirectToLogin() {
  if (typeof window === 'undefined') return
  const locale = window.location.pathname.split('/')[1] || 'vi'
  window.location.assign(`/${locale}/login`)
}

export function createApiAuth(api: AxiosInstance) {
  const channel = typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('auth')
    : null
  let refreshQueue: Promise<boolean> | undefined
  let logoutInProgress: Promise<void> | undefined
  let sessionEnded = false

  function broadcastAuth(message: AuthMessage) {
    channel?.postMessage(message)
  }

  function endSession() {
    sessionEnded = true
    useUserStore.getState().reset()
  }

  channel?.addEventListener('message', (event: MessageEvent<AuthMessage>) => {
    if (event.data?.type !== 'LOGOUT' || sessionEnded) return
    endSession()
    redirectToLogin()
  })

  async function finishLogout() {
    // Let an in-flight rotation settle before revoking its refresh cookie.
    await refreshQueue
    await api.post('/auth/logout', {}, quiet).catch(() => {})
    await api.put('/clear-cookies', {}, quiet).catch(() => {})
    broadcastAuth({ type: 'LOGOUT' })
    redirectToLogin()
  }

  function clientLogout() {
    if (logoutInProgress) return logoutInProgress
    if (sessionEnded) return Promise.resolve()
    endSession()
    logoutInProgress = finishLogout()
    return logoutInProgress
  }

  async function refreshSession() {
    let success = false
    try {
      const response = await api.post('/auth/refresh-token', undefined, quiet)
      success = response.status === 200
    } catch {
      success = false
    }
    broadcastAuth({ type: success ? 'REFRESH_SUCCESS' : 'REFRESH_FAILURE' })
    return success
  }

  function canRefresh(config: AxiosRequestConfig) {
    const path = config.url?.split('?')[0]
    return !!path && path !== '/clear-cookies' &&
      (!path.startsWith('/auth/') || path === '/auth/socket-token')
  }

  async function recoverUnauthorized(request: RetriableRequest, error: unknown) {
    if (sessionEnded) throw error
    if (!request._retry) {
      request._retry = true
      refreshQueue ??= refreshSession().finally(() => { refreshQueue = undefined })
      const refreshed = await refreshQueue
      if (refreshed && !sessionEnded) return api(request)
    }

    void clientLogout()
    throw error
  }

  return { canRefresh, recoverUnauthorized, broadcastAuth, clientLogout, isSessionEnded: () => sessionEnded }
}
