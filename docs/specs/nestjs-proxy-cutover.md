# NestJS proxy cutover

## Contract

- The browser continues to call same-origin `/api/*`. The Next.js server sends
  those requests to the configured NestJS gateway at `/api/v1`.
- Login preserves the backend's HTTP 200 envelope and forwards all five cookies.
  Auth cookies are httpOnly. HTTPS frontend requests receive secure cookies.
- Refresh forwards the incoming cookies and relays both rotated cookies. Logout
  forwards the refresh cookie for revocation and clears the frontend cookies.
  The existing socket-token and clear-cookies endpoints remain available.
- Business calls forward the method, query, body, access token, and return the
  backend HTTP status and response body. `GET /api/users/me` supplies locale,
  appearance and role permissions.
- Legacy invite, recovery and registration endpoints point to the NestJS
  compatibility routes. Unimplemented operations return the gateway's error.
- The frontend can install, build and start without database credentials. The
  backend repository owns database configuration, migrations and API docs.

## Verification

Run lint, type checking, the production build, Vitest and Playwright. Use
the NestJS development gateway and real test accounts to verify login,
preference sync, authenticated reads, refresh rotation and logout.
