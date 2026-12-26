# ADR-030: Equipment totals count only the activities linked to it; mounting is a template

**Date**: 2026-12-17
**Status**: Proposed
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)

## Context

[ADR-016](ADR-016-equipment-usage-calculated-by-backend.md) lets a gadget
inherit the activities of the bicycles it is mounted on, between its purchase
and its deactivation date. The gadget–bicycle link has no mounting date, so
mounting, unmounting or moving a gadget changes the totals of past activities,
and a gadget without a purchase date counts every ride of its bicycles.
Wahoo rides arrive without equipment, so the user assigns a bicycle later and
the gadgets should follow from it ([ADR-021](ADR-021-wahoo-as-sync-provider.md)).

## Options Considered

### Option 1: Count only linked activities; mounting pre-fills the activity form

- Pros: One rule for bicycles and gadgets. A total never changes unless the
  user edits an activity. The calculation gets simpler.
- Cons: A one-time data migration is needed. Existing and imported activities
  list a gadget only after the user assigned it.

### Option 2: Add a mounting date to the link and keep inheriting

- Pros: No change to how activities are linked.
- Cons: Every mounting needs a date, history must be maintained by hand, and
  the inheritance rule stays hard to explain.

### Option 3: Keep ADR-016

- Pros: No work.
- Cons: Totals and maintenance status change retroactively.

## Decision

**Chosen**: Option 1.

- A bicycle or gadget collects the distance and moving time of the activities
  that link to it. Nothing is inherited from mounted bicycles, and the
  purchase and deactivation dates do not limit what counts.
- `Bike.totalTime` and `Gadget.totalTime` (moving time in seconds) are added
  next to `totalDistance`. A merged activity counts once, as before.
- Mounting is a template of the UI. Choosing a bicycle on an activity adds the
  gadgets mounted on it (not those out of service or bought after the activity
  date) to the form, where the user can remove them. Changing or removing the
  bicycle removes the old bicycle's gadgets and keeps the others; a gadget
  mounted on both stays. The activity dialog and the inline edit of the table
  apply it. The API stores exactly the `gadgetIds` it receives.
- A migration (`LinkMountedGadgetsToActivities`) links every gadget to the
  activities it inherited under ADR-016, including soft-deleted activities and
  merge originals, so every total and maintenance status stays the same.

ADR-016 stays valid for everything else: backend calculation on read, the
GraphQL fields, the maintenance status and its paging. Only its inheritance and
date-window rule is superseded.

## Consequences

### Positive

- Mounting and unmounting never change a total.
- The calculation and its documentation are simpler.

### Negative / Trade-offs

- A gadget collects distance only from activities the user (or the pre-fill)
  linked. A user who mounts a gadget and never assigns it to activities sees no
  distance. Adding a gadget to many past activities at once is tracked in #315.
- The migration cannot be undone: `Down` does nothing, because migrated links
  cannot be told apart from links the user set.

## Implementation Notes

- Backend: `EquipmentUsage`, `EquipmentUsageQuery` and
  `EquipmentTotalsDataLoader` in `src/backend/Athlify.Api/Domain/Equipment/`.
- Frontend: `gadgetIdsAfterBikeChange` in
  `src/frontend/athlify/src/features/activities/mountedGadgets.ts`, used by
  `ActivityEditDialog` and `activityCellEdit`. Creating an activity from the
  Garage (#308) is expected to use it as well.
