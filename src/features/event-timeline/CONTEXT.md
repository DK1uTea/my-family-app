# Event Timeline context

Event Timeline is the first module gated by role and action permissions. Its route is
`/[locale]/event-timeline` and its module key is `event-timeline`. The sidebar displays
it only when `/api/users/me` returns `role.navbar` containing this key or `*`. The page
requires `event-timeline.read`; future APIs and components require their action keys such
as `event-timeline.create`. The backend owns its permission catalog and exposes it through
`GET /api/permissions`; frontend route/component guards use FE-owned permission keys and
the user's granted keys from `/api/users/me`. The private shell loads these keys
before rendering the page guard. NestJS enforces action permissions on every API call.

`event-timeline.upload` is reserved for a future upload action; no current route accepts
uploads. The first business slice is specified in `docs/specs/event-timeline.md`, with the
HTTP contract in `my-family-app-be` under `/api/v1/event-timeline`. The page lists events in a
timeline and exposes a Sheet-based create form only to users with `event-timeline.create`.
Child retains read access without create permission. APIs derive tenant scope from the
authenticated actor and enforce `event-timeline.read` or `event-timeline.create` server-side,
including direct requests that bypass the UI. Initial event dates are calendar dates,
locations are free text, and Google Drive URLs are stored as references only. OAuth, Drive
validation/sharing, automatic covers, media listing and deletes are later scope and
need a separate approved spec before implementation.

The timeline supports vertical and horizontal layouts through the URL query param `view`
(`vertical` or `horizontal`). Missing and invalid values display the vertical layout.
Both layouts keep the same page, permissions and newest-first order. The view is client
presentation state and is stored in the URL.

Switching between layouts gives a brief fade when motion is enabled. The preference
for reduced motion also applies if it changes while the page is open.

Event details open from the event title on the timeline. Users with `event-timeline.edit` can
update title, date, description, location, participants and thumbnail link. The update API
replaces participant associations atomically, preserves album links, and scopes the event and
participants to the authenticated tenant. Album links are read-only in the edit form; edits
do not inspect Drive links or synchronize Drive permissions. The contract is in the phase 2
section of `docs/specs/event-timeline.md`.

The open edit form retains entered values when the details of the same event refetch.
If the participant picker fails to load, retry it from the form before submitting.
Create and edit keep the form open on failure and show the localized backend error code
when a translation exists. The list and details show the participant’s email when their
name is missing. Pagination is hidden during a list error or when there are no items.
