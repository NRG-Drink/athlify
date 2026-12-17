# ADR-016: Equipment distance and maintenance status are calculated by the backend; mounted gadgets inherit bicycle distance

**Date**: 2026-11-29
**Status**: Proposed; the inheritance of mounted bicycle activities is superseded by [ADR-030](ADR-030-equipment-totals-from-linked-activities.md)
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)

## Context

The Garage (#88) has to show how far each bicycle and gadget has been ridden
and which maintenance is due (#137). Maintenance cycles store only their
intervals (`intervalDistance`, `intervalDays`) and `lastServiceDate`.
Activities carry the distance and link to one bicycle (`bikeId`) and to
any number of gadgets.

Gadgets are linked to activities only by hand. Strava activities name the
bicycle (gear) and never a gadget, so a part such as a chain would collect
almost no distance and its cycle would report "OK" long after it was due. The
gadget–bicycle link ("mounted on") has no mounting date.

The Dashboard aggregates on the client
([ADR-014](../frontend/adr/ADR-014-dashboard-client-side-aggregation.md)),
because it needs the whole filtered history anyway.

## Options Considered

### Option 1: The backend calculates on read; a gadget counts its own and its mounted bicycles' activities

- Pros: The due rule is a domain rule with one implementation, and the
  frontend only displays it. The Garage needs a few numbers per item, not
  the activity history. Mounted parts get realistic distances from Strava
  data. Nothing is stored, so there is no staleness and no migration.
- Cons: Without a mounting date, a gadget moved to another bicycle takes on
  that bicycle's whole history in its total distance. Every Garage read
  costs a query per field type.

### Option 2: The backend calculates; a gadget counts only activities that list it

- Pros: Exact for explicit links; simplest rule.
- Cons: Mounted parts stay near 0 km for Strava users and show a false "OK".

### Option 3: Calculate in the frontend from the activity list

- Pros: Follows the Dashboard pattern; no backend work.
- Cons: The Garage would have to load every activity. The due rule would live
  in the client and would have to be repeated for any other consumer.

### Option 4: Store running totals on the equipment

- Pros: Cheap reads.
- Cons: Every activity change, delete, merge, gadget mounting or service date
  would have to update the totals. A missed path leaves wrong values, and a
  migration is needed.

## Decision

**Chosen**: Option 1.

The GraphQL fields are:

- `Bike.totalDistance` and `Gadget.totalDistance`;
- `MaintenanceCycle.distanceSinceService`, `daysSinceService` and `status`;
- `dueMaintenanceCycleCount` on the query root, the number of the caller's
  cycles with status `DUE`, for the navigation badge (added with #166, while
  the ADR was still proposed);
- `maintenanceCycles` on the query root, a connection of the caller's cycles
  in urgency order (`DUE`, `DUE_SOON`, `UNKNOWN`, `OK`, `INACTIVE`, then the
  more used interval, name and id), filtered by status and by bicycle or
  gadget with or without the related equipment (added with #234, while the ADR
  was still proposed).

Status, order and therefore paging of `maintenanceCycles` cannot come from the
database, because nothing of them is stored. The query loads the caller's
cycles with their progress, filters, sorts and pages them in memory, and then
loads only the page's records. A user has tens to a few hundred cycles. The
cursor holds the sort values rather than a position, so a cycle serviced or
deleted between two pages does not make the next page skip another one. A
later service history (#200) records past services; this list keeps returning
the current state of each cycle.

The status values are `OK`, `DUE_SOON`, `DUE`, `UNKNOWN` and `INACTIVE`.

All of them are calculated per request from the active activities, through
the owner and `NotDeleted` query filters. A gadget counts the activities that
list it and those of the bicycles it is currently mounted on, each activity
once. Activities of a mounted bicycle count only from the gadget's purchase
date to its deactivation date (UTC days, both included; a missing date leaves
that side open). An activity that lists the gadget always counts, because a
user put it there. This date window was added on 2026-12-05 (#214), while the
ADR was still proposed.

## Consequences

### Positive

- The Garage and any later consumer show one consistent maintenance status.
- Chains, tyres and similar parts get distances from Strava rides without
  manual tagging.
- Values are never stale, and nothing needs a migration.

### Negative / Trade-offs

- A gadget's total distance is overstated after it moves between bicycles,
  until a mounting date exists; without a purchase date it also includes
  activities from before the gadget was owned. The distance since service
  stays bounded by the last service date, which users usually set when they
  fit a part.
- The enum values are public API. Removing or renaming one breaks clients.
- A Garage read loads the activity rows of the requested equipment. This
  suits a personal history of a few thousand activities. A much larger
  history would need SQL aggregation.

## Implementation Notes

- **Pure rules:**
  - `MaintenanceDueCalculator` holds the days, the 90 % / 100 % thresholds,
    worst interval wins, `UNKNOWN` and `INACTIVE`, and the service-day
    boundary.
  - `EquipmentUsage` holds the inherited gadget distance.
  - Both are in `src/backend/Athlify.Api/Domain/` (`Maintenance/` and
    `Common/`).
- **Loading:**
  - `EquipmentUsageQuery` loads projected rows, optionally only from a day
    on.
  - `MaintenancePaging` orders and pages the maintenance list.
  - `MaintenanceProgressQuery` calculates cycle progress from the rides since
    the earliest last service of the selected cycles.
  - Class-based GreenDonut DataLoaders (`BikeDistanceDataLoader`,
    `GadgetDistanceDataLoader`, `MaintenanceProgressDataLoader`) batch per
    list.
  - Each batch uses its own DI scope and `AthlifyDbContext`, because the
    request's context may serve sibling root fields at the same time.
- **Time:** "today" comes from `TimeProvider` (UTC date), so tests can fix
  it.
- **A future mounting date:** add the date to the gadget–bicycle link and
  filter in `EquipmentUsage.DistanceOfGadget`, superseding this ADR's
  inheritance rule.
- **Related docs:** the rules are in
  [CONCEPT §3.5](../../concept/CONCEPT.md#35-garage-bicycles-and-gadgets),
  and the API in [`api-design.md`](../../concept/api-design.md).
