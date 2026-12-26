# ADR-018: Saved views are stored per user as an opaque, frontend-versioned JSON payload in `jsonb`

**Date**: 2026-11-29
**Status**: Proposed
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)

## Context

The Saved views of the Activities, Events and Body-Stats grids and the
Dashboard Presets were kept in the browser's `localStorage`
(`athlify.{activities,events,bodystats,dashboard}.views.v1`). They were lost
with the browser data and never reached another device (#128).

Their content is UI state that changes whenever a grid gets a column or a
filter: the URL query of the Activities page, the grid filter model, the sort
model, the column layout of a grid, the URL search of the Dashboard. The
frontend already owned this format and versioned it through the key suffix.

## Options Considered

### Option 1: One table with an opaque `jsonb` payload and a `JSON` scalar

- Pros: A new view or filter field needs no backend, migration or schema
  change. The backend contract stays small: owner, scope, name, version and
  payload. The format stays where it is defined and used, in the frontend
  codecs.
- Cons: The backend cannot validate the content of a view, and the schema
  does not describe it. Old payloads have to be handled by the frontend.

### Option 2: Typed tables and GraphQL types per view kind

- Pros: The schema documents every field, and the backend validates them.
- Cons: Every new column or filter of a grid needs a migration, a schema
  change and a backend release. The backend would duplicate UI concepts such
  as AG Grid filter and column models.

### Option 3: Keep `localStorage`

- Pros: No backend work, works offline.
- Cons: Views stay tied to one browser and are lost with its data.

## Decision

**Chosen**: Option 1 — One table with an opaque `jsonb` payload.

Saved views are UI state, not domain data. Keeping their format in the
frontend avoids coupling backend releases to grid changes, while the server
still enforces ownership, the name and size limits, and that the payload is a
JSON object.

## Consequences

### Positive

- Saved views and Presets belong to the user and are available on every
  device.
- Grids can add columns and filters without a backend change.

### Negative / Trade-offs

- The frontend must read old payload versions or skip them. Entries whose
  `version` it does not know are not shown.
- Concurrent edits from two devices are last write wins.
- The payload is not queryable in a typed way through the API.

## Implementation Notes

- Table `SavedViews`: `UserId`, `Scope` (`Activities`, `Events`, `BodyStats`,
  `Dashboard`, stored as a string), `Name` (1–80 characters), `Version` (≥ 1),
  `Color` (optional) and `Data` (`jsonb`), plus the common `Entity` columns. `(UserId, Scope,
  Name)` is unique. Ownership uses the named owner query filter
  ([ADR-009](ADR-009-ownership-query-filters.md)).
- The backend only checks that `data` is a JSON object of at most 32 KB and
  that a scope holds at most 100 views. It never reads the payload's fields.
  Rules are reported per
  [ADR-015](ADR-015-validation-error-contract.md): `NOT_OBJECT`,
  `TOO_LARGE` (`maxBytes`), `VERSION_NOT_POSITIVE` and `LIMIT_REACHED`
  (`maxCount`).
- The GraphQL payload field uses Hot Chocolate's `Any` scalar (HC 16 has no
  separate `JSON` scalar), which the Relay compiler maps to `unknown`.
- `saveSavedView` creates or replaces the view with the same scope and name.
  `updateSavedView(id, savedView)` replaces `version` and `data` of one view by
  id and, when `savedView.name` is given, renames it in the same save; it
  returns `null` for an unknown or foreign id, and a name of another view fails
  with the rule `NAME_TAKEN`. No migration is needed: the unique index
  `(UserId, Scope, Name)` already covers it.
- The colour of a view is, like its name, a column (`Color`, one of the tag
  colours, empty for automatic) and not part of the payload, so
  `setSavedViewColor` changes it without saving the view's state.
- The frontend payload codecs live next to each page's grid state and set
  their own `version`. Column layouts and last-used preferences stay in
  `localStorage`.
- Relative dates (`now-30d/d`, #179) are plain strings in the existing date
  fields of the payload, so they need no new `version` and no backend change;
  the frontend resolves them when it builds a query.
