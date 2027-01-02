import { cookies } from 'next/headers'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleSocketToken } from '@/app/api/auth/_controllers/socket-token.controller'
import { API_URL } from '@/lib/constant'

vi.mock('next/headers', () => ({ cookies: vi.fn() }))

function setAccessCookie(value?: string) {
  vi.mocked(cookies).mockResolvedValue({
    get: (name: string) => name === 'accessToken' && value ? { value } : undefined,
  } as Awaited<ReturnType<typeof cookies>>)
}

afterEach(() => vi.unstubAllGlobals())

describe('socket token controller', () => {
  it.each([200, 401])('relays the backend status %s and response without caching', async (status) => {
    setAccessCookie('access-cookie')
    const body = status === 200
      ? { status, data: { token: 'backend-token' } }
      : { status, error_code: 'AUTH_SESSION_INVALID' }
    const fetchMock = vi.fn().mockResolvedValue(Response.json(body, { status }))
    vi.stubGlobal('fetch', fetchMock)

    const response = await handleSocketToken()

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_URL}/auth/socket-token`)
    expect(new Headers(fetchMock.mock.calls[0]?.[1].headers).get('authorization')).toBe('Bearer access-cookie')
    expect(fetchMock.mock.calls[0]?.[1].cache).toBe('no-store')
    expect(response.status).toBe(status)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    await expect(response.json()).resolves.toEqual(body)
  })

  it('rejects requests without an access cookie', async () => {
    setAccessCookie()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const response = await handleSocketToken()

    expect(response.status).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
