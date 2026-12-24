# ADR-019: The activities calendar shares the table's filter state and loads its weeks outside the Relay store

**Date**: 2026-12-03
**Status**: Proposed
**Deciders**: Frontend team (pending review)

## Context

The Activities calendar (issue #169) shows the activities per day in scrolling weeks with a week summary
and must use the same filters as the Activities table. The table pages its rows through an AG Grid
datasource; the calendar needs every activity of a date range at once and has its own date window
that must not clash with the table's `from` and `to`.

## Options Considered

### Option 1: A second filter implementation in the calendar

- Pros: No change to the table.
- Cons: Two implementations of the same URL, query and `where` logic drift apart.

### Option 2: One URL-backed filter hook used by both pages

- Pros: `parseActivityQuery`, `activityQueryVariables` and the quick-filter draft exist once; the
  filter parameters survive the Table | Calendar toggle.
- Cons: The table's saved views and column state stay in `useActivitiesPageState`, so the hook has
  to be split.

## Decision

**Chosen**: Option 2. `useActivityFilterState` holds the URL-backed query, the quick-filter draft
and the categorical filter handlers; `useActivitiesPageState` composes it. The calendar replaces the
table's `from`, `to` and `sort` with its window of weeks, keeps the numeric column filters from the URL
(editable only in the table) and fetches all pages of the window with `fetchQuery` and
`network-only`, like the Dashboard ([ADR-013](ADR-013-grid-lists-fetch-outside-the-relay-store.md),
[ADR-014](ADR-014-dashboard-client-side-aggregation.md)); the window starts around the current week and grows by eight weeks when the scroll nears its top or bottom, while the loaded data stays; an edit or delete reloads the window.
Fitness, fatigue and form of a week are computed in the browser from the filtered activities with a
126-day warm-up, so under a filter they describe the matching activities only.

## Consequences

- A change of the filter parameters belongs to one place; the toggle carries `type`, `bike`,
  `tag`, `wind`, `q` and the `filter.*` column filters.
- A week with very many activities loads in pages of 200 and is not capped; only the weeks near the scroll position are loaded.
- One load is one GraphQL request: the weeks and the warm-up days with a TSS are combined with `or` and split by date in the browser. Loading starts two viewport heights before an edge, and each week row only renders again when its own data changes.
- Fitness values differ from the Dashboard's unfiltered values when filters are active.

## Implementation Notes

- Since #219 the table takes its URL state from the shared `useGridPageState`
  with `activitiesUrlFormat`
  ([ADR-032](../../adr/ADR-032-one-view-envelope-and-three-state-layers.md)),
  and only the calendar uses `useActivityFilterState`. Both still read and write
  the parameters through `activityQuery.ts`.
