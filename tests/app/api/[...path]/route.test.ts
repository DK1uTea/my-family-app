import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET, PATCH } from '@/app/api/[...path]/route';

describe('business proxy', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns a frontend translation key after the upstream fetch fails', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network unavailable'));
    vi.stubGlobal('fetch', fetchMock);

    const response = await GET(
      new NextRequest('http://localhost/api/users/me'),
      { params: Promise.resolve({ path: ['users', 'me'] }) },
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      status: 502, message: 'BACKEND_UNREACHABLE', error_code: 'BACKEND_UNREACHABLE',
    });
  });

  it('uses the cookie bearer token and syncs preferences from users/me', async () => {
    const envelope = { status: 200, data: { settings: { preferredLanguage: 'en', appearance: 'dark' } } };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(envelope));
    vi.stubGlobal('fetch', fetchMock);

    const response = await GET(new NextRequest('https://family.test/api/users/me', {
      headers: { cookie: 'accessToken=cookie-token', authorization: 'Bearer other-token' },
    }), { params: Promise.resolve({ path: ['users', 'me'] }) });

    const [url, forwarded] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/users\/me$/);
    expect(forwarded.headers.get('authorization')).toBe('Bearer cookie-token');
    expect(forwarded.headers.has('cookie')).toBe(false);
    expect(response.cookies.get('preferredLanguage')).toMatchObject({ value: 'en', secure: true });
    expect(response.cookies.get('NEXT_LOCALE')?.value).toBe('en');
    expect(response.cookies.get('appearance')?.value).toBe('dark');
    await expect(response.json()).resolves.toEqual(envelope);
  });

  it('forwards a mutation body, query and upstream error status', async () => {
    const envelope = { status: 403, message: 'AUTH_INSUFFICIENT_PERMISSION' };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(envelope, { status: 403 }));
    vi.stubGlobal('fetch', fetchMock);
    const body = { name: 'Family' };

    const response = await PATCH(new NextRequest('http://localhost/api/tenants/test?search=a%2Bb', {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', cookie: 'accessToken=token' },
    }), { params: Promise.resolve({ path: ['tenants', 'test'] }) });

    const [url, forwarded] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/tenants\/test\?search=a%2Bb$/);
    expect(forwarded.method).toBe('PATCH');
    expect(JSON.parse(new TextDecoder().decode(forwarded.body))).toEqual(body);
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual(envelope);
  });

  it('does not replay a write after a network error', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network unavailable'));
    vi.stubGlobal('fetch', fetchMock);

    const response = await PATCH(new NextRequest('http://localhost/api/tenants/test/activate', {
      method: 'PATCH',
    }), { params: Promise.resolve({ path: ['tenants', 'test', 'activate'] }) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(502);
  });
});
