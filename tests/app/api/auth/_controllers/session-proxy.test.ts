import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleLogout } from '@/app/api/auth/_controllers/logout.controller';
import { handleRefreshToken } from '@/app/api/auth/_controllers/refresh-token.controller';

const expiredCookies = [
  'accessToken=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  'refreshToken=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT',
];

function request(path: string, cookie?: string) {
  return new NextRequest(`http://localhost/api/auth/${path}`, {
    method: 'POST',
    headers: cookie ? { cookie } : {},
  });
}

function mockFetch(result: unknown, status: number, cookies: string[]) {
  const headers = new Headers();
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  const fetchMock = vi.fn().mockResolvedValue(Response.json(result, { status, headers }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('auth session controllers', () => {
  it.each([
    ['AUTH_REFRESH_TOKEN_MISSING', undefined],
    ['AUTH_REFRESH_TOKEN_INVALID', 'refreshToken=invalid-refresh'],
  ])('preserves 401 and forwards cookie expiry for %s', async (errorCode, cookie) => {
    const envelope = { status: 401, message: errorCode, error_code: errorCode };
    const fetchMock = mockFetch(envelope, 401, expiredCookies);

    const response = await handleRefreshToken(request('refresh-token', cookie));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual(envelope);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('cookie')).toBe(cookie ?? null);
    expect(response.headers.getSetCookie()).toEqual(expiredCookies);
  });

  it('rotates both cookies while preserving the refresh envelope', async () => {
    const envelope = { status: 200, message: 'Success', data: { accessToken: 'new-access' } };
    const rotated = [
      'accessToken=new-access; Path=/; HttpOnly; SameSite=Lax',
      'refreshToken=new-refresh; Path=/; HttpOnly; SameSite=Lax',
    ];
    const fetchMock = mockFetch(envelope, 200, rotated);

    const response = await handleRefreshToken(request('refresh-token', 'refreshToken=old-refresh'));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(envelope);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/v1\/auth\/refresh-token$/);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('cookie')).toBe('refreshToken=old-refresh');
    expect(response.headers.getSetCookie()).toEqual(rotated);
  });

  it('forwards the refresh cookie to revoke the session on logout', async () => {
    const fetchMock = mockFetch({ status: 200, message: 'OK' }, 200, expiredCookies);

    const response = await handleLogout(request('logout', 'refreshToken=current-refresh'));

    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/v1\/auth\/logout$/);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('cookie')).toBe('refreshToken=current-refresh');
    expect(response.headers.getSetCookie()).toEqual(expiredCookies);
  });

  it('clears local cookies when logout cannot reach the gateway', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('unavailable')));

    const response = await handleLogout(request('logout', 'refreshToken=current-refresh'));

    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie()).toHaveLength(2);
    expect(response.headers.getSetCookie()[0]).toContain('accessToken=');
    expect(response.headers.getSetCookie()[1]).toContain('refreshToken=');
  });
});
