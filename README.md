# My Family App

Next.js App Router frontend for `my-family-app-be`. Browser API requests stay on the
frontend origin. Next.js forwards them to the NestJS HTTP gateway, which owns
authentication, authorization and business operations.

## Start locally

1. Start `my-family-app-be` with `pnpm dev` using its development environment.
   The HTTP gateway listens on port 3001 and Core gRPC on port 50051.
2. Copy `.env.example` to `.env.local`. Set `API_BASE_URL=http://localhost:3001`
   and the public reCAPTCHA site key.
3. Run `pnpm install` and `pnpm dev` here. Open http://localhost:3000.

The proxy appends `/api/${NEXT_PUBLIC_API_VERSION}` to the configured origin. The
version defaults to `v1` and the origin falls back to `NEXT_PUBLIC_API_BASE_URL`
and then `http://localhost:3001`. Set `API_BASE_URL` at runtime in deployments and
add the frontend host to `ALLOWED_DOMAINS`. The backend repository owns database
configuration, migrations, seed data and OpenAPI.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm test
pnpm test:e2e
```

Playwright exercises the live Next.js proxy and NestJS development backend. Set
`E2E_USER_EMAIL` and `E2E_USER_PASSWORD` for a tenant account with Event Timeline
read and edit permissions, and enable `SKIP_CAPTCHA_VERIFICATION=true` in the
backend development environment. Set `NEXT_PUBLIC_E2E_SKIP_CAPTCHA=true` in the
frontend development environment to run headless UI sign-ins without the CAPTCHA
script. Run `pnpm test:e2e login/errors --grep 'refuses to submit'` with
`NEXT_PUBLIC_E2E_SKIP_CAPTCHA=false` on a fresh frontend dev server to verify the
form's behavior when the CAPTCHA script fails. Keep credentials in ignored
environment files.

See the [frontend architecture](docs/01-ARCHITECTURE.md) and [Docker setup](DOCKER.md).
