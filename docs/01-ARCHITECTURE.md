# 01 — Architecture

## API boundary

```text
Browser → apiProxy (/api) → Next.js Route Handlers → NestJS (/api/v1)
```

- `src/lib/api.ts` is the same-origin Axios client. It handles envelopes, GET retries
  after refresh, translated errors and cross-tab logout.
- `src/app/api/auth/` forwards login, refresh, logout and account recovery to NestJS.
  Login carries business status in its JSON envelope with HTTP 200. Refresh and logout
  send the incoming cookies so NestJS can rotate or revoke the refresh token.
- `src/app/api/[...path]/route.ts` forwards business requests with the access token
  from the httpOnly cookie. It keeps the upstream HTTP status and body, and syncs
  preferences from `GET /api/users/me`.
- `src/proxy.ts` checks request domains and applies session and locale routing.
  NestJS enforces session validity, tenant scope and permission checks.

The server-side origin comes from `API_BASE_URL`, then `NEXT_PUBLIC_API_BASE_URL`,
then `http://localhost:3001`. The version defaults to `v1`. The backend owns
Postgres, Drizzle migrations, and OpenAPI.

## Frontend directories

```text
src/
├── app/api/              # Next.js BFF and catch-all API proxy
├── app/[locale]/         # Locale-aware page routes
├── features/<name>/      # Feature UI, hooks and CONTEXT.md
├── i18n/                 # Locale routing and navigation
├── lib/                  # API client and shared utilities
└── shared/               # UI primitives, providers and application state
tests/                    # Vitest, mirroring paths under src/
e2e/modules/              # Playwright, one directory per module
```

Frontend module specs live in `docs/specs/`. NestJS API contracts live in
`my-family-app-be`.
