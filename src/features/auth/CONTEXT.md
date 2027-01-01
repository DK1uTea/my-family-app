# Authentication feature context

This is the canonical business and API context for `src/features/auth`. Update it
in the same change whenever authentication behavior, validation, routing, cookies,
session handling, permissions bootstrap, or an auth endpoint changes.

## Scope and routes

Public routes: `/[locale]/login`, `/forgot-password`, `/registration`,
`/reset-password`. The module also owns `AppInitializer`, which bootstraps the
current user before private pages render.

Route guard: `src/proxy.ts` treats a request as authenticated when either
`accessToken` or `refreshToken` exists. Auth pages redirect authenticated users to
`/[locale]/dashboards`; all other pages redirect unauthenticated users to login.

## Runtime flow

### Login and bootstrap

```text
LoginForm
  -> POST /api/auth/login
  -> Next.js forwards credentials, CAPTCHA token and client headers to NestJS
  -> NestJS checks CAPTCHA, credentials and tenant membership
  -> Next.js relays access, refresh, locale and appearance cookies
  -> private layout mounts AppInitializer
  -> GET /api/users/me through the Next.js proxy
  -> NestJS loads session, profile, preferences and role
  -> useUserStore receives profile, role navbar, action permissions and settings
  -> dashboard/app renders
```

Both session cookies are httpOnly and scoped to the frontend origin. On HTTPS,
Next.js relays them with `Secure`. The business proxy forwards the access token
as bearer authorization. NestJS validates the session, role and tenant scope.
The Axios client in `src/lib/api.ts` and `src/lib/api-auth.ts` refreshes on a 401
from authenticated API requests, including writes. A failed refresh or a second 401
starts logout.

Login rules:

- Email must be valid; password is required and has a six-character client-side
  minimum.
- The client waits up to five seconds for reCAPTCHA v3, executes action `login`,
  and waits for a token before submitting. The frontend development E2E option
  submits an empty token, which NestJS accepts only when its dev bypass is enabled.
- NestJS verifies CAPTCHA before checking email, password and `rememberMe`.
  Next.js preserves HTTP 200 and the gateway's application status in the envelope.
- NestJS returns `WRONG_PASSWORD` plus the live
  `attemptsRemaining` value. The form displays that value inline under password.
- `AUTH.LOGIN.ACCOUNT_LOCKED` is displayed inline with the backend lock duration;
  the UI falls back to 15 minutes only when no duration is returned.
- Status `200` is normal success. Status `203` is also successful login, but means
  the user should be warned to change their password. The backend message is
  shown as a warning before navigation.
- `redirectTo` from the login URL wins after success; otherwise navigation goes
  to `/dashboards`.
- Successful login broadcasts `LOGIN` before navigation. Other login tabs open
  their locale's dashboard. Tabs on other routes reset their user store and reload
  to start the new account with a fresh React Query cache.

Cookie/session rules:

- `accessToken`: httpOnly, 15 minutes, path `/`.
- Signed access claims use the local DB membership: `roleKey` and nullable `tenantId`.
- `refreshToken`: httpOnly, seven days, path `/`.
- Locale and appearance come from the local user's preferences during login; invalid/missing
  values fall back to Vietnamese (`vi`) and `light`.
- Reactive refresh handles expired access tokens on 401 status. Concurrent requests in
  one tab wait on a shared promise. The `family-app-auth-refresh` Web Lock serializes
  cross-tab refresh, login, and logout. An available rotation that completed after an
  original request started is reused. The `REFRESH_SUCCESS` message and a same-origin
  timestamp let waiting tabs detect it, including before the message arrives. Browsers
  without Web Locks fall back to per-tab refresh.
- Failed requests are retried once after successful refresh, with their original method and payload.
- Logout immediately resets profile, preferences, permissions and navbar in memory. Concurrent
  callers share one logout. The initiating tab waits for an active refresh, attempts to revoke
  the NestJS refresh session and clear the cookies via Next.js, then broadcasts `LOGOUT` and
  redirects to its locale login page. A failed refresh follows the same cleanup and broadcasts
  `REFRESH_FAILURE`. Receiving tabs reset and redirect without repeating the cleanup.
- Same-origin storage records the latest session change so older requests can be canceled
  while a tab waits to receive a broadcast. Auth tokens and account data stay out of storage.
- The authenticated shell places the brand logo in the sidebar header and the logout
  action in the sidebar footer. The avatar menu keeps the user-settings link; both shell
  entry points use the existing `clientLogout()` flow.

### Invite registration

```text
POST /api/auth/verify-invite-user
  -> validate invite
  -> POST /api/auth/accept-invite
  -> POST /api/auth/registration-token
  -> optional GET /api/users/presigned-upload-url
  -> optional PUT image to object storage
  -> optional PATCH /api/users/avatar
  -> return to login
```

The registration hook uses same-origin `fetch` for the API requests.
The invite code comes from `?invite=`. A missing or invalid code returns to login.
First name, last name, password and repeated password are required; passwords
must satisfy the shared password policy and match. Avatar accepts PNG/JPEG up to
10 MiB, is cropped to JPEG client-side, and is optional. Account creation remains
successful when avatar presign/upload/attach fails.

### Password recovery

```text
forgot form -> POST /api/auth/forgot-password
reset page -> GET /api/auth/verify-reset-token
reset form -> POST /api/auth/reset-password
```

Invite registration, registration tokens, avatar operations and password recovery
remain compatibility routes. The current NestJS implementation returns HTTP 501.

## API flow inventory

| Trigger | Browser call | Actual destination | Source |
| --- | --- | --- | --- |
| Current user | `GET /api/users/me` | `GET /api/v1/users/me` | `(hooks)/use-me.ts` |
| Login | `POST /api/auth/login` | `POST /api/v1/auth/login` | `login/(hooks)/use-login-form.ts` |
| Forgot password | `POST /api/auth/forgot-password` | controller -> `/api/v1/auth/forgot-password` | `forgot-password/(hooks)/use-forgot-password-form.ts` |
| Verify reset | `GET /api/auth/verify-reset-token` | `/api/v1/auth/verify-reset-token` | `reset-password/(hooks)/use-verify-reset-token.ts` |
| Reset password | `POST /api/auth/reset-password` | `/api/v1/auth/reset-password` | `reset-password/(hooks)/use-reset-password-form.ts` |
| Verify invite | `POST /api/auth/verify-invite-user`, body `{code}` | `POST /api/v1/auth/verify-invite-user` | `registration/(hooks)/use-verify-invite.ts` |
| Registration presign | `GET /api/users/presigned-upload-url` | NestJS `/api/v1/users/*` | `registration/(hooks)/use-registration-form.ts` |
| Registration upload | `PUT {presignedUrl}` | object storage | same hook |
| Set avatar | `PATCH /api/users/avatar`, body `{avatar: key}` | NestJS `/api/v1/users/*` | same hook |
| Accept invite | `POST /api/auth/accept-invite`, body invite code, identity and passwords | `POST /api/v1/auth/accept-invite` | same hook |
| Registration token | `POST /api/auth/registration-token`, body email/password | `POST /api/v1/auth/registration-token` | same hook |
| Refresh | `POST /api/auth/refresh-token` | `POST /api/v1/auth/refresh-token` | `src/lib/api.ts` |
| Socket token | `GET /api/auth/socket-token` | `GET /api/v1/auth/socket-token` with the access cookie as bearer authorization and caching disabled | `socket-token.controller.ts` |
| Logout | `POST /api/auth/logout`, `PUT /api/clear-cookies` | NestJS `/api/v1/auth/logout` and local cookie deletion | `src/lib/api.ts` |

Important route handlers: `src/app/api/auth/{login,refresh-token,socket-token,logout,
forgot-password,accept-invite,registration-token,verify-invite-user}/route.ts`.

## State and cache

- Query keys: `["me"]`, `["verify-invite", invite]`,
  `["verify-reset-token", token]`.
- `useUserStore` is the application source for module navbar access, action permissions,
  profile and preferences. `role.navbar` controls module navigation; `role.permissions`
  drives route/component presentation guards. Backend authorization remains authoritative.
- The Next.js login handler relays gateway error codes and login attempt metadata.
- Add new backend error codes to both `messages/en.json` and `messages/vi.json`.

`useMe()` maps profile data, `role.navbar`, and `role.permissions` into
`useUserStore`. The backend derives both lists from the persisted role. Missing
permission/navbar data maps to an empty list. Legacy user permission/navbar columns
no longer grant access. Dashboard and Settings are always visible on the client;
gated modules use `role.navbar`, and actions use permission keys through
`RouteGuard`/`ComponentGuard` or `useHasPermission`. These FE guards only control
presentation; APIs enforce their policies on the server. It also applies language,
appearance, currency and date format. The server's default currency is VND; migration
`20261104092115_normalize_saved_currency_preferences` converts every existing
user preference currency to VND. Currency preferences do not convert stored
business amounts.
The client falls back to `{ code: "VND", symbol: "₫" }` when the profile omits
currency. The private shell's `AppInitializer` loads the profile before normal
page rendering.
Action permissions deny access while they are uninitialized. The private shell stays hidden
until a successful bootstrap applies the permissions. An unrecovered 401 shows loading while
logout redirects. Server errors show full-page maintenance, and other failures show a retryable
error page.

## Development accounts

Seed development accounts from `my-family-app-be`. Playwright reads its account
credentials from the frontend's ignored `.env.local` or `.env`.

## Change checklist

Update route guard classification, cookie path/httpOnly settings, interceptor
auth-route exclusions, `useUserStore` mapping and both locale messages when
changing auth. Test success/failure login, reload, expired token, multi-tab logout,
invalid invite and invalid reset token. Status `203` must remain a successful
login with a password-change warning.
