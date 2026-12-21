# Spec: Event Timeline API foundation

**Status:** Approved for the first backend delivery slice. See
`docs/specs/event-timeline.md` for the shared full-slice contract.

## Objective

Provide the first-party API and persistence needed to load timeline events and create an
event from a future Event Timeline drawer. This is the backend foundation only; it does not
include the drawer UI or Google Drive processing.

## Assumptions

- The API is served under `/api/event-timeline/events` and follows the existing response
  envelope and Route Handler → controller → module service → repository → Drizzle flow.
- Event data is tenant-owned. Tenant identity comes from the authenticated actor context,
  never from the request body.
- Participants are registered users in the actor's tenant. Participant IDs are persisted;
  their email addresses are available from the user records when a later Drive phase needs
  them.
- Event date is a calendar date, not a timestamp. It is stored as a SQL `date` and
  serialized as `YYYY-MM-DD`.
- `thumbnailLink` and album Drive URLs are stored as submitted references in this phase.
  No Drive API validation, OAuth, permission sharing, media discovery, or cover fallback
  happens yet.
- Existing permission keys are used: `event-timeline.read` for GET routes and
  `event-timeline.create` for POST. The current role setup grants create to admin/adult;
  child currently has read and upload only.
- QA owns all test files; dev changes implementation files only.

## Scope and behavior

- `GET /api/event-timeline/events` returns events belonging to the authenticated actor's
  tenant, with participant summaries and persisted link references.
- The list uses pagination compatible with existing list APIs, ordered by event date
  descending and ID ascending for ties.
- `GET /api/event-timeline/events/{id}` returns one event only when it belongs to the
  actor's tenant; missing and cross-tenant IDs return the same not-found response.
- `POST /api/event-timeline/events` creates an event in the actor's tenant and records the
  actor as creator. It accepts required title, event date and at least one participant;
  optional description, location, thumbnail link and zero or more album links are stored.
- Creation rejects participant IDs that do not exist or are outside the actor's tenant.
  Duplicate participant IDs are deduplicated. The event and participant associations are
  persisted atomically.
- `GET /api/event-timeline/participants` returns registered users from the actor's tenant
  for the create-event participant picker.
- Location is optional free text. Album links must be syntactically valid HTTPS Google Drive
  URLs; thumbnail links may be any syntactically valid HTTPS URL. This phase stores these
  references and does not call the Drive API.
- Invalid payloads return HTTP 400 with the standard error envelope; unauthenticated
  requests return 401; missing permission returns 403; missing or out-of-scope event IDs
  return 404.
- No update, delete, add-link, Drive authorization, permission synchronization, thumbnail
  resolution, or Story Player media endpoint is part of this phase.

## Data and API contract

- `POST /api/event-timeline/events` request fields use existing camelCase API conventions:
  `title`, `eventDate`, `description?`, `location?`, `participantIds[]`,
  `thumbnailLink?`, and `albumLinks[]?`.
- Event reads return `id`, `title`, `eventDate`, `description`, `location`,
  `participantIds` or participant summaries, `thumbnailLink`, `albumLinks`, `createdBy`,
  `createdAt`, and `updatedAt`.
- `GET /api/event-timeline/events` returns `{ items, pagination }` inside the standard
  response envelope. Detail and create return the event in `data`.
- `GET /api/event-timeline/participants` returns `{ items }` in `data`; each item contains
  the user ID, display name and registered email address.
- Use normalized event, participant-association, and album-link tables unless implementation
  review identifies a clear existing project pattern that better fits these relations.
- Route contracts are added to `src/server/openapi/contracts.ts` and the generated OpenAPI
  document is refreshed with the repository command.

## Architecture

- Route methods and permission policy: `src/app/api/event-timeline/events/`.
- HTTP parsing and response mapping: `src/app/api/event-timeline/` controller(s).
- Use cases and validation/business rules: `src/server/modules/event-timeline/`.
- Repository contract and Drizzle adapter: `src/server/layer-data/event-timeline/`.
- Schema and migration: `src/server/drizzle/schema/` and generated migration artifacts.
- Tenant filtering is enforced in repository predicates for every read and write.
- Keep files focused, readable, consistent with neighboring modules, and within the repo's
  200-line limit.

## Out of scope

- Frontend timeline page, form drawer, UX design, translations, and browser verification.
- Google OAuth, token storage, Drive link validation, sharing, and permission sync.
- Automatic thumbnail selection or image proxying.
- Story Player, combined photo/video retrieval, upload, editing, deletion, and event
  contribution workflow.
- Cross-tenant events or participants.

## QA coverage

QA authors tests for required and optional payload validation, successful create, participant
tenant validation, atomic persistence behavior, list ordering/pagination, detail lookup,
tenant isolation, authentication, and read/create permission enforcement. QA records RED
evidence against the pre-change baseline before implementation is considered verified.

## Success criteria

- Authenticated authorized users can create an event with metadata, participant IDs, and
  optional link references, and retrieve it through list/detail APIs.
- All event and participant reads/writes are scoped to the authenticated tenant.
- OpenAPI route coverage and generated document match the implemented API.
- QA-owned cases cover each behavior above; `pnpm db:check`, `pnpm openapi:check`,
  `pnpm typecheck`, `pnpm lint`, and `pnpm test` are reported with their actual results.

## Decisions for this slice

- Newest event date first, then stable ID ordering, for list results.
- Free-text location; structured coordinates are deferred.
- Child retains its current read-only Event Timeline permission set.
- Duplicate participant IDs are silently deduplicated.
- Album references accept syntactically valid HTTPS Google Drive URLs; thumbnail references
  accept any syntactically valid HTTPS URL. Actual accessibility and sharing are deferred to
  the Drive integration phase.

## Phase 2: view and update event metadata

**Status:** Approved and implemented. See the phase 2 contract in
`docs/specs/event-timeline.md`.

- Add `PUT /api/event-timeline/events/{id}` with `event-timeline.edit` authorization.
- Treat the request as a complete replacement of title, date, description, location,
  participant IDs and thumbnail link; require title, date and at least one participant.
- Validate every participant against the actor's tenant and replace event and participant
  records atomically. Update `updatedAt` on success.
- Preserve associated album-link records unchanged. This slice does not inspect links or sync
  Drive permissions when participant membership changes.
- Tenant-scope the lookup and update; missing and cross-tenant event IDs share the existing
  not-found result.
- QA owns coverage for validation, update success/failure, tenant isolation, permission,
  participant replacement and album-link preservation.

