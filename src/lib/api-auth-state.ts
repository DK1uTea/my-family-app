export type AuthMessage =
  | { type: 'REFRESH_SUCCESS'; at: number }
  | { type: 'REFRESH_FAILURE' }
  | { type: 'LOGOUT' }
  | { type: 'LOGIN' }

export type SessionChange = Exclude<AuthMessage, { type: 'REFRESH_SUCCESS' }>['type']

type SharedAuthState = {
  refreshedAt?: number
  change?: { type: SessionChange; revision: number }
}

const AUTH_STATE_KEY = 'family-app-auth-state'

export function readAuthState(browser?: Window): SharedAuthState {
  try {
    const stored = browser?.localStorage.getItem(AUTH_STATE_KEY)
    return stored ? JSON.parse(stored) ?? {} : {}
  } catch {
    return {}
  }
}

export function writeAuthState(browser: Window | undefined, state: SharedAuthState) {
  try {
    if (!browser) return false
    browser.localStorage.setItem(AUTH_STATE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
