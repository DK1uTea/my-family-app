import axios, { type AxiosInstance, type AxiosResponse } from 'axios'
import { toast } from 'sonner'
import { createApiAuth, type RetriableRequest } from '@/lib/api-auth'
import { getErrorMessage } from '@/lib/get-error-message'

type ServerEnvelope = {
  status: number
  message?: string | string[]
  error_code?: string
  data?: unknown
}

function isEnvelope(data: unknown): data is ServerEnvelope {
  return typeof data === 'object' && data !== null && 'status' in data && typeof data.status === 'number'
}

function unwrapEnvelope(response: AxiosResponse) {
  const { data } = response
  if (!isEnvelope(data)) return response

  if (data.status >= 400) {
    const message = Array.isArray(data.message) ? data.message[0] : data.message
    throw new axios.AxiosError(
      message ?? String(data.status),
      String(data.status),
      response.config,
      response.request,
      { ...response, status: data.status },
    )
  }

  return { ...response, status: data.status }
}

function applyRequestInterceptor(instance: AxiosInstance) {
  instance.interceptors.request.use((config) => {
    if (auth.canRefresh(config) && auth.isSessionEnded()) throw new axios.CanceledError('Session ended')
    const request: RetriableRequest = config
    request._startedAt = Date.now()
    if (typeof window === 'undefined') return config
    const locale = window.location.pathname.split('/')[1] || 'vi'
    const visitorId = localStorage.getItem('fingerprint') || ''
    config.headers.set('x-lang', locale)
    config.headers.set('x-user-identifier', visitorId)
    return config
  })
}

export const apiProxy = axios.create({
  baseURL: '/api',
  timeout: 60_000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

const auth = createApiAuth(apiProxy)
export const { broadcastAuth, clientLogout } = auth

applyRequestInterceptor(apiProxy)
// Register separately so HTTP failures and errors thrown while unwrapping use the same path.
apiProxy.interceptors.response.use((response) => {
  if (auth.canRefresh(response.config) && auth.isSessionEnded()) {
    throw new axios.CanceledError('Session ended')
  }
  return unwrapEnvelope(response)
})
apiProxy.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isCancel(error) || !axios.isAxiosError<ServerEnvelope>(error)) throw error

  const { config, response } = error
  if (response?.status === 401 && config && auth.canRefresh(config)) {
    return auth.recoverUnauthorized(config, error)
  }

  const skipToast = (config as { _skipToast?: boolean } | undefined)?._skipToast
  if (response && response.status >= 400 && !skipToast) {
    const { message, error_code: errorCode } = response.data ?? {}
    toast.error(getErrorMessage(errorCode ?? (Array.isArray(message) ? message[0] : message)))
  }

  throw error
})
