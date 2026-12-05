# ADR-020: A merge is an activity row; its originals are hidden by a query filter

**Date**: 2026-12-05
**Status**: Proposed
**Deciders**: Backend and frontend team (pending review)
**Amends**: [ADR-008](ADR-008-domain-data-model.md) (merge membership), [ADR-009](ADR-009-ownership-query-filters.md) (named filters)

## Context

A ride that was recorded in several parts (a paused device, a stop at a cafe) must appear as one activity in the
Activities table, the calendar and every total. The original records must not be lost: the Strava synchronization
matches them by their external reference, and the user must be able to split the merge again.

ADR-008 stored a merge as a separate `ActivityMerge` record with totals, linked through `Activity.mergeId`. The
originals stayed in the list, so the table showed every part, and every aggregate had to choose between the originals
and the merge totals. The Activities table uses the server-paged AG Grid row model, which cannot show child rows.

## Options Considered

### Option 1: Separate merge record, originals stay listed (ADR-008)

- Pros: Already built; the originals are never touched.
- Cons: The table shows the parts, not one activity. A merged row would need a combined list of two record types.
  The merge cannot carry the descriptive fields (bicycle, tags, description) without a second copy of them.

### Option 2: The merge is an `Activity` row (`source = MERGED`); originals point to it and are hidden

- Pros: One row per ride in the grid, the calendar and the Dashboard; sorting, filtering, paging and inline editing
  work as for any activity. The merged activity carries its own bicycle, gadgets, tags and values, so equipment
  usage counts it with no special case. Splitting deletes the merged row and shows the originals again.
- Cons: Every read must exclude the originals; the totals of the merged row no longer follow the originals.

## Decision

**Chosen**: Option 2.

- `Activity.MergedIntoId` (nullable self reference) marks an original; `Source.Merged` marks the merged activity.
- A third named query filter `NotMergeMember` (`MergedIntoId == null`) hides the originals, next to `Owner` and
  `NotDeleted`. Lists, `node(id)`, equipment usage and all client aggregates therefore never see them. Only the merge
  mutations and `Activity.mergedActivities` (a data loader with its own context) ignore the filter.
- The merged activity starts with the earliest original's start, description, type, bicycle, gadgets, tags, mood, effort
  and wind. Time, distance, elevation gain and TSS are sums (empty when no original has a value), heart rate minimum
  and maximum are the extremes and the average is weighted by time.
- The merged activity is editable like any activity. The sums are calculated when originals are merged, added or
  removed; nothing recalculates them silently afterwards, and edits of an original (which is hidden, but editable through `updateActivity`) do not propagate. A reset recalculates the sums from the originals on request.
- An original belongs to at most one merge, merging a merged activity merges flat (its originals join the new merge), and a merge with fewer than two
  originals is split. Deleting a merged activity soft-deletes its originals too, after a confirmation in the UI.
- A migration converts each existing `ActivityMerge` into a merged activity row (fields of the first active original,
  stored totals, tags and gadgets of that original) and drops the table.

## Consequences

### Positive

- The grid, the calendar, the Dashboard and the Garage need no merge-specific code.
- The Strava synchronization keeps matching the originals; a split restores them unchanged.

### Negative / Trade-offs

- A new read that must see hidden originals has to opt out of `NotMergeMember` explicitly.
- Deleting vehicles, gadgets and tags relies on foreign keys (and join-table cascades) for hidden originals.
- Strava updates to an original do not change the merged activity; how to show such a change is open.

## Implementation Notes

- Backend: `Domain/Activities/ActivityMerging.cs`, `ActivityMergeMutations.cs`, `MergedActivitiesDataLoader.cs`,
  `Database/AthlifyDbContext.cs`, migration `MergedActivityRow`.
- Frontend: `features/activities/ActivityMergeDialog.tsx`, `ActivityMergeCreateDialog.tsx`,
  `useActivityMergeMutations.ts`.
- Concept: [`activity-management.md`](../../concept/activity-management.md#merging-activities),
  [`data-model.md`](../../concept/data-model.md#activity-merges).
