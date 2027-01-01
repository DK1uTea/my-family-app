# 03 — Auth and Authorization

## Token Model

| Token | Storage | Lifetime | Who sets it |
|---|---|---|---|
| Access Token | `accessToken` cookie | 15 minutes | NestJS, relayed by Next.js |
| Refresh Token | `refreshToken` cookie | Seven days | NestJS, relayed by Next.js |

Both cookies are httpOnly with path `/`. Login uses `SameSite=Strict`, while refresh
uses `SameSite=Lax`. On HTTPS the frontend relays them with `Secure`. Next.js reads
the access cookie and forwards its value as bearer authorization for business requests.
NestJS validates the session and enforces permissions. Login also sets locale and
appearance cookies, which are readable by the client.

## Route Guard (`src/proxy.ts`)

In Next.js 16, `proxy.ts` is the middleware entry point directly.

```
Incoming request
  ├── Path = "/"         → redirect to /{locale}/dashboards  (if AT/RT present)
  │                      → redirect to /{locale}/login       (if no AT/RT)
  ├── Path = "/login"
  │   └── AT/RT present  → redirect to /{locale}/dashboards
  ├── Protected segment  → no AT/RT → redirect to /{locale}/login
  └── Everything else   → pass to next-intl middleware (locale normalisation)
```

## Axios Interceptor Flow (`src/lib/api.ts`)

```
Request interceptor:
  1. Attach x-lang header (from URL path locale)
  2. Attach x-user-identifier (browser fingerprint)
  3. Record the request start time for reactive session recovery
  (Browser automatically sends httpOnly cookies to /api/* via withCredentials: true)

Response interceptor:
  1. Unwrap server envelope { status, message, error_code, data }
  2. If an authenticated request returns 401 → wait for the shared refresh result
     → retry the original request once with the updated cookies
  3. For other HTTP errors → resolve error_code via getErrorMessage() and throw AxiosError
     → show the localized error unless the caller suppresses the toast
  4. If refresh fails or the retry returns 401 → clear the local session and cookies

clientLogout():
  1. Reset the initiating tab's user store
  2. POST /api/auth/logout & PUT /api/clear-cookies → revoke the session and clear auth cookies
  3. BroadcastChannel('auth').postMessage({ type: 'LOGOUT' })
  4. window.location.assign(/{locale}/login)
```

## Cross-Tab Coordination

Tabs on the same origin use the `family-app-auth-refresh` Web Lock to serialize
requests that change auth cookies. Before rotating the refresh token, a waiting tab
checks when the most recent rotation completed. If it completed after the failed request
started, the tab can retry immediately with the shared cookies. Same-origin storage holds
the timestamp and latest session change so waiting tabs can read them before the channel
message arrives. It holds no tokens or profile data. Browsers without Web Locks run each
tab's single-flight refresh directly.

`BroadcastChannel('auth')` shares these messages across tabs:

- `REFRESH_SUCCESS` includes the completion timestamp `at`. Waiting tabs use it when retrying.
- `REFRESH_FAILURE` and `LOGOUT` reset the user store and redirect to login. The initiating
  tab handles cookie cleanup, so receiving tabs make no logout request.
- `LOGIN` is sent after login succeeds, before the initiating tab navigates. A receiving tab
  on its login page opens `/{locale}/dashboards`. Other tabs reset the user store and reload to
  bootstrap the current account with a fresh query cache.

## Realtime & Socket Connections (`GET /api/auth/socket-token`)

For persistent connections that connect directly to the backend gateway (Socket.IO chat, SSE notification streams), client components obtain a short-lived token on-demand:

- Endpoint: `GET /api/auth/socket-token`
- Next.js forwards the httpOnly `accessToken` cookie as bearer authorization. NestJS validates it
  and returns `{ data: { token } }` with caching disabled by the proxy.
- Client uses this token to establish the Socket.IO connection (`query: { token }`) or SSE stream (`Authorization: Bearer <token>`).

## Axios Instances

| Instance | Export | Base URL | Use |
|---|---|---|---|
| `apiProxy` | named | `/api` | Every API call — auth (login, refresh, clear-cookies, socket-token) and all other regular calls |

`apiProxy` always routes through the Next.js server (`/api`), never straight to the backend — see the API Client section in `CLAUDE.md` for how the catch-all proxy forwards by module.

```ts
import { apiProxy } from '@/lib/api';

export async function login(dto: LoginDto) {
  const { data } = await apiProxy.post<LoginResponse>('/auth/login', dto);
  return data;
}

// All other hooks → also call apiProxy
```

## Locale Sync (post-login locale redirect)

`useMe()` (`src/features/auth/(hooks)/use-me.ts`) fetches `/users/me` directly via `apiProxy` and applies the user's preferred language/appearance/permissions on load — no dedicated `<LocaleSync>` wrapper involved:

```tsx
async function fetchMe(): Promise<MeData> {
  const response = await apiProxy.get('/users/me');
  return response.data.data as MeData;
}

const query = useQuery({ queryKey: ['me'], queryFn: fetchMe });
// on query.data change: setLocale(data.settings.preferredLanguage), setTheme(...), etc.
```

---

*Next: `04-UI-COMPONENTS.md`.*
