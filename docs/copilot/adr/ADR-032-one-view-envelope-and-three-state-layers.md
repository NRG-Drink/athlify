# ADR-032: One saved-view envelope and three state layers for all data pages

**Date**: 2026-12-19
**Status**: Proposed
**Deciders**: Marco Ebneter (pending team review)

## Context

The four data pages (Dashboard, Activities, Body-Stats, Events) kept their
state in different ways (#219). A Dashboard preset held only filters, so the
table columns and the charts stayed whatever the browser had. Activities and
the Dashboard stored a URL string in a view, Events and Body-Stats a structured
object, and the "view is modified" check existed in two copies.

## Options Considered

### Option 1: One structured envelope and one comparison, format per page inside it

- Pros: One lifecycle and one comparison. A page only describes its filters
  and display settings. The grid payload already has this shape, so it does not
  change.
- Cons: Activities and the Dashboard need a new version, which an older
  frontend does not show.

### Option 2: Keep the formats and only add the missing Dashboard fields

- Pros: No new version for Activities.
- Cons: Keeps two hooks and two comparisons; every new setting is added twice.

## Decision

**Chosen**: Option 1.

A saved view is `{ filters, sort, columns, extra, fullWidth? }`. A part a view
does not store is left as it is when the view is applied, and does not count
for "changed". The backend keeps treating the payload as opaque
([ADR-018](ADR-018-saved-views-as-opaque-jsonb.md)).

State lives in three layers with fixed roles:

1. **URL**: what defines the data a link must reproduce: filters, range or
   period, sort, and on the Dashboard grouping, Compare mode and layout.
2. **Saved view (server)**: the URL state plus columns and display settings.
3. **Browser storage**: the last URL state, the last columns and display
   settings, the chosen view and pure UI choices.

The versions are per scope. `Events` and `BodyStats` stay at version 1, because
their payload does not change. `Activities` and `Dashboard` write version 2 and
read their version 1 payloads.

## Consequences

### Positive

- A view restores the same page on every device.
- A new display setting is added in one place per page.

### Negative / Trade-offs

- After a rollback, an older frontend does not show version 2 views. The rows
  stay and return with the newer frontend.
- The Initial presets are written by the backend, so it duplicates the
  Dashboard format. This replaces the payload description of
  [ADR-019](ADR-019-initial-presets-seeded-per-user.md); its decision to copy
  presets per user stays.

## Implementation Notes

- `components/saved-views/`: `createPageViewCodec`, `pageViewMatches`,
  `usePageViews`.
- Columns are compared by order, width, visibility and pin, over the columns
  the view knows.
