# 06 — Integration

## API boundary

Browser requests go through `apiProxy` to Next.js at `/api`. The route handlers
proxy authentication and business requests to the NestJS gateway at
`<API_BASE_URL>/api/v1`. The server forwards session cookies for login, refresh
and logout. Business routes use bearer authorization from the access cookie.
`GET /api/health/database` forwards the gateway's connectivity response.

## Frontend API rules

- Define a fetcher inline at the top of the hook file; extract a service only when multiple
  hooks reuse it.
- No try/catch in the fetcher; the API client's response interceptor handles global error
  toasts.
- NestJS responses use `{ status, message, error_code, data }`.
- `getErrorMessage(error_code)` resolves translated strings from the `errors` namespace
  in `src/messages/en.json` and `vi.json`.
- New `error_code` values require matching translation keys in both locale files.
- The proxy preserves upstream HTTP status and body. Login has an HTTP 200
  transport and carries its application status in the envelope.

## TanStack Query and URL state

- Existing data fetching is CSR through TanStack Query and `apiProxy`.
- Default query behavior is configured in `src/lib/query-config.ts`.
- Invalidate cache with `queryClient.invalidateQueries()` after mutations.
- Include URL filter state in query keys so nuqs changes select the correct cached result.

```text
nuqs setFilters(...)
  → URL changes
  → queryKey changes
  → TanStack Query reads cache or fetches
  → hook fetcher → apiProxy → same-origin Next.js route
  → NestJS gateway
  → component renders result
```

## Forms, state, and dates

| Layer | Location | Responsibility |
|---|---|---|
| Zod schema | `(helpers)/<feature>-schema.ts` | Validation rules and TypeScript types |
| Form hook | `(hooks)/use-<name>-form.ts` | `useForm`, resolver, submit and mutation |
| Component | `(components)/<name>-form.tsx` | Accessible field rendering |
| Child fields | `useFormContext()` | Decomposed or multi-step forms |

Validation messages use i18n keys. Zustand stores application-wide state that belongs
neither in the URL nor the server cache.

API timestamps are UTC instants. Use `formatDate`, `nowUtc`, and `toApiDate`
from `src/lib/date-utils.ts` for application dates.
