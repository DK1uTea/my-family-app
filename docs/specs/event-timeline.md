# Spec: Event Timeline

> The UI and HTTP contracts below remain in use. The server implementation and database workflows moved to `my-family-app-be` during the [proxy cutover](nestjs-proxy-cutover.md).

**Status:** Approved scope for the first delivery slice. Backend is implemented before the
frontend. Google Drive processing remains a later phase.

Phase 2 (event details and metadata editing) is implemented; its contract is recorded below.

The timeline list now has vertical and horizontal views. The original table references below
describe Phases 1 and 2. The current list behavior is in the final section.

## Objective

Let a family member browse family timeline events and create an event with its basic
metadata and participants. The first UI is intentionally simple: a table and a create
button that opens a side drawer using the existing `Sheet` component.

## Assumptions

- Events belong to one tenant/family; the authenticated actor's tenant is authoritative.
- Participants are registered users in that same tenant. The backend returns eligible
  participants for the form; the client does not infer tenant membership.
- Event date is a calendar date (`YYYY-MM-DD`), not a timestamp.
- Location is optional free text for this slice. Coordinate/map support can be added later.
- The event list is ordered newest event date first, with stable ID ordering for equal dates.
- Duplicate participant IDs are deduplicated by the backend.
- Album links must be syntactically valid HTTPS Google Drive URLs. Thumbnail links may be
  any syntactically valid HTTPS URL. This slice stores references without calling Google.
- Current role permissions are retained: admin/adult can read and create; child can read but
  cannot create. Server permissions remain authoritative.
- Existing locale, API envelope, error handling, data-fetching, form and UI component
  patterns must be followed. Interactive controls must meet the accessibility skill rules.

## Scope and behavior

### Backend

- `GET /api/event-timeline/events` returns the authenticated tenant's events, newest first,
  with pagination, participants and stored link references.
- `GET /api/event-timeline/events/{id}` returns a tenant-scoped event; an event in another
  tenant is indistinguishable from a missing event.
- `GET /api/event-timeline/participants` returns registered members of the actor's tenant
  needed to populate the participant picker.
- `POST /api/event-timeline/events` creates an event with required title, event date and at
  least one participant; description, location, thumbnail link and album links are optional.
- Creation records the actor as creator and persists event, participants and links
  atomically. Participant IDs outside the tenant are rejected. Duplicate IDs are stored
  once.
- All API routes require authentication and `event-timeline.read`, except create, which
  requires `event-timeline.create`. The server derives tenant scope from the authenticated
  identity and ignores any tenant ID in the payload.
- Invalid data returns HTTP 400, unauthenticated access 401, missing permission 403, and
  missing or cross-tenant event IDs 404 using the standard API error envelope.

### Frontend

- Event Timeline retains its existing route and permission-gated access.
- The page loads events from the first-party API and shows them in a table with title, date,
  participants and description, with a clear loading, empty and error state.
- Users with `event-timeline.create` see a **Create event** button. Activating it opens a
  right-side `Sheet` with an accessible title and a form.
- The form includes title, event date, optional description and location, a multi-select of
  tenant participants, optional thumbnail URL and optional album Drive URLs.
- Required fields and URL formats are validated. Field errors are associated with their
  inputs and announced to assistive technology.
- A failed participant lookup can be retried from the form.
- Submitting a valid form calls the create API. On success the sheet closes, the table
  refreshes, and success feedback is shown. On failure, the sheet stays open and the user
  receives the localized backend error when its code is known, or generic create feedback.
- Users without create permission can browse the table but do not see or invoke the create
  action.
- All user-facing strings are translated in both `en.json` and `vi.json`.

## Data and API contract

- Event request fields: `title`, `eventDate`, `description?`, `location?`,
  `participantIds[]`, `thumbnailLink?`, `albumLinks[]?`.
- Event reads include `id`, `title`, `eventDate`, `description`, `location`, participant
  summaries, `thumbnailLink`, `albumLinks`, `createdBy`, `createdAt` and `updatedAt`.
- List responses use `{ items, pagination }` inside the existing API envelope.
- Persist normalized event, participant-association and album-link records. Avoid duplicating
  participant email addresses; resolve them from member records when needed.
- Update OpenAPI contracts and generated output for every new first-party route.

## Architecture

- Backend follows Route Handler → controller → event-timeline service → repository contract
  → Drizzle adapter.
- API routes live under `src/app/api/event-timeline/`; server module and repository live in
  the corresponding `src/server/modules/` and `src/server/layer-data/` folders.
- Frontend stays in the existing `src/features/event-timeline/` feature folder and follows
  neighboring feature conventions for hooks, query keys, forms, translations and components.
- Database changes use Drizzle schema plus a generated migration. No route/controller/service
  performs direct Drizzle access.
- Keep each file focused, readable and under 200 lines; each component has its own file.

## Out of scope

- Google OAuth, Drive metadata inspection, restricted-link confirmation and permission sync.
- Automatic cover selection, Drive media listing, photo/video slideshow and Story Player.
- Event delete, contribution to an existing event, uploads, map picker and coordinate
  validation.
- New top-level module or sidebar registration; Event Timeline already exists.

## Testing strategy (QA-owned)

- Backend unit/API coverage: validation, creation, link input rules, duplicate participant
  handling, list ordering/pagination, detail lookup, tenant isolation, auth and permission
  checks, participant listing and atomic persistence.
- Frontend component coverage: loading/empty/error/table states, permission-gated create
  action, Sheet open/close, field validation, submit success/failure and translated labels.
- E2E: the create-event business flow against the real backend after API and UI are ready.
- Dev does not create or edit test files. QA owns all test cases and records RED evidence.

## Success criteria

- An authorized user can load their tenant's events and member options, create an event, and
  see the created event in the table.
- Users cannot read or attach participants from another tenant.
- A user without create permission cannot create through either UI or direct API request.
- The Sheet and form are keyboard-operable and have accessible names, labels and errors.
- Both locales render correctly; OpenAPI, typecheck, lint, QA tests and browser verification
  are reported with actual command results.

## Later phase

Drive link validation, OAuth, sharing, participant permission sync, automatic thumbnail
resolution and unified media retrieval require a separate approved spec before implementation.

## Phase 2: view and edit events

**Status:** Approved and implemented.

### Decisions

1. A user with `event-timeline.read` can open an event from the table and view its details.
2. A user with `event-timeline.edit` can edit any event in their tenant; edit permission is
   not limited to the event creator. The permission key already exists in the role catalog.
3. Editing replaces the event's editable metadata: title, date, description, location,
   participants and thumbnail link. Required title/date/at least one participant remain
   required.
4. Album links are displayed in event details but cannot be changed in this phase. This
   avoids implying that restricted-link validation or Drive permission sharing is active.
5. The event details and edit form use the existing `Sheet` pattern; edit opens the same
   form prefilled with event data. No separate route is introduced.
6. Participants must still belong to the event tenant. Removing a participant updates the
   event relationship only; Drive access is not synchronized until the Google integration
   phase.

### Backend scope

- Add `PUT /api/event-timeline/events/{id}` requiring authentication and
  `event-timeline.edit`.
- Accept the editable metadata fields from the create contract. Validate the complete
  replacement payload and reject participant IDs outside the actor's tenant.
- Update the event, participant associations and thumbnail reference atomically, preserve
  album-link records, and refresh `updatedAt`.
- Keep tenant ownership derived from the authenticated actor. Missing and cross-tenant IDs
  return the same 404 response.
- Return the updated event using the existing event read shape and response envelope.
- Update the OpenAPI contract and generated document.

### Frontend scope

- Activating a table row opens a details Sheet showing all event metadata, participants,
  thumbnail reference and album links.
- Users with `event-timeline.edit` see an Edit action. Users without it can view details but
  cannot open the edit form or invoke the update API successfully.
- Edit opens the existing event form prefilled with editable metadata; album links are
  presented as read-only details.
- Background refreshes of the same event preserve the open form's values.
- On successful save, close the edit form, refresh the list/detail data and show localized
  success feedback. On failure, keep the form open and show the localized backend error
  when its code is known, or generic update feedback.
- Preserve accessible Sheet names, field labels, keyboard operation and announced errors in
  both locales.

### QA coverage

- Service/API: complete payload validation, successful update, participant tenant checks,
  atomic relationship replacement, album-link preservation, updated timestamp, tenant
  isolation, authentication and edit permission.
- Components: opening details, read-only role, edit permission gating, prefilled form,
  validation, successful update and failed update state.
- Browser: one real-backend flow that opens an event, edits it, saves and sees the updated
  values in the list.

### Success criteria

- An authorized tenant editor can view and update event metadata and participants.
- A read-only user can view event details but cannot edit through UI or API.
- A user cannot update an event or attach participants across tenant boundaries.
- Existing album links survive metadata edits unchanged.
- Locale, OpenAPI, typecheck, lint, QA tests and browser verification pass.

## Timeline list views

- Users can switch the event list between vertical and horizontal. Horizontal milestones
  alternate above and below the axis within a scrollable list. Vertical milestones alternate
  at wide widths and use a single side at narrow widths.
- Opening a URL with `view=vertical` or `view=horizontal` restores that choice. A missing or
  invalid value uses vertical. The view lives in the URL.
- The list preserves the current page on a view change and uses the same newest-first event
  order, pagination and read/create permissions across layouts.
- Milestones display the name, date, participants and description. Selecting the title uses
  the existing event details action. Loading, error and empty states are available in either view.
- The list and details show the participant's email when their name is missing. Pagination
  is available when the list has items and the request has succeeded.
- The layout controls are keyboard operable and expose the active view to screen readers.
  The timeline respects the preference for reduced motion.
