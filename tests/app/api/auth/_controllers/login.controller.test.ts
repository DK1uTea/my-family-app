import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleLogin } from '@/app/api/auth/_controllers/login.controller';

const payload = { email: 'adult@example.test', password: 'secret', rememberMe: true, captchaToken: 'captcha' };
const tokens = { accessToken: 'access-token', refreshToken: 'refresh-token' };

function request(protocol = 'http', headers: Record<string, string> = {}) {
  return new NextRequest(`${protocol}://localhost/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('login controller', () => {
  it.each([
    ['AUTH_LOGIN_MISSING_CREDENTIALS', 400, {}],
    ['AUTH_CAPTCHA_FAILED', 400, {}],
    ['AUTH.LOGIN.ACCOUNT_LOCKED', 423, { attemptsRemaining: 0, loginBlockDuration: 900 }],
  ])('preserves the HTTP 200 login envelope for %s', async (errorCode, status, details) => {
    const envelope = { status, message: errorCode, error_code: errorCode, ...details };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(envelope)));

    const response = await handleLogin(request());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(envelope);
  });

  it.each([
    ['http', {}, false],
    ['https', {}, true],
    ['http', { 'x-forwarded-proto': 'https' }, true],
  ] as const)('relays all five cookies with the client-facing security attributes (%s, %j)', async (protocol, proxyHeaders, secure) => {
    const headers = new Headers();
    headers.append('set-cookie', 'accessToken=access-token; Path=/; HttpOnly; Secure; SameSite=Strict');
    headers.append('set-cookie', 'refreshToken=refresh-token; Domain=backend.test; Path=/; HttpOnly; Secure; SameSite=Strict');
    headers.append('set-cookie', 'preferredLanguage=en; Path=/; SameSite=Strict');
    headers.append('set-cookie', 'NEXT_LOCALE=en; Path=/; Expires=Wed, 21 Oct 2037 07:28:00 GMT');
    headers.append('set-cookie', 'appearance=dark; Path=/; SameSite=Lax');
    const result = { status: 203, message: 'AUTH_PASSWORD_CHANGE_REQUIRED', data: tokens };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(result, { headers }));
    vi.stubGlobal('fetch', fetchMock);

    const response = await handleLogin(request(protocol, {
      ...proxyHeaders,
      'user-agent': 'qa-browser',
      'x-forwarded-for': '203.0.113.7, 10.0.0.1',
      'cookie': 'appearance=light',
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(result);
    const [url, forwarded] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/auth\/login$/);
    expect(new Headers(forwarded.headers).get('user-agent')).toBe('qa-browser');
    expect(new Headers(forwarded.headers).get('x-forwarded-for')).toBe('203.0.113.7, 10.0.0.1');
    expect(new Headers(forwarded.headers).get('cookie')).toBe('appearance=light');
    expect(await new Response(forwarded.body).json()).toEqual(payload);
    const cookies = response.headers.getSetCookie();
    expect(cookies.map((cookie) => cookie.split(';')[0])).toEqual([
      'accessToken=access-token', 'refreshToken=refresh-token', 'preferredLanguage=en',
      'NEXT_LOCALE=en', 'appearance=dark',
    ]);
    for (const cookie of cookies) expect(cookie.includes('; Secure')).toBe(secure);
    for (const cookie of cookies.slice(0, 2)) expect(cookie).toContain('; HttpOnly');
    expect(cookies[1]).not.toContain('Domain=');
    expect(cookies[3]).toContain('Expires=Wed, 21 Oct 2037 07:28:00 GMT');
  });

  it('uses the HTTP 200 envelope when the gateway cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('unavailable')));

    const response = await handleLogin(request());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: 502, error_code: 'BACKEND_UNREACHABLE' });
  });
});
