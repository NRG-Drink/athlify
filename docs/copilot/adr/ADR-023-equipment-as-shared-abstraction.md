# ADR-023: Bicycles and gadgets are equipment in the API and the app; the tables stay separate

**Date**: 2026-12-05
**Status**: Proposed
**Deciders**: Backend and frontend team (pending review)
**Amends**: [ADR-008](ADR-008-domain-data-model.md) (equipment tables)

## Context

Bicycles and gadgets share the `Equipment` base class, but resolvers, data loaders and the Garage page
were written twice, and every feature that touches equipment would have to be built twice. Linking Events to
equipment (issue 201) must refer to "equipment" once.

## Options Considered

### Option 1: Keep two tables; share the abstraction in the API and in the code

- Pros: No data migration; ADR-008's tables, join tables and foreign keys stay. The GraphQL contract of existing
  clients is unchanged apart from additions.
- Cons: A link from another record (maintenance cycle, later an Event) still needs one nullable foreign key per table.

### Option 2: One `Equipment` table with a kind discriminator

- Pros: One foreign key for every link to equipment.
- Cons: A data migration that touches activities, tags, gadget links and maintenance cycles; bicycle-only and
  gadget-only columns and relations become nullable.

## Decision

**Chosen**: Option 1. The tables of ADR-008 stay.

- GraphQL: `interface Equipment` with brand, model, nickname, purchase date, deactivation date, description, price,
  source, tags, total distance and maintenance cycles. `Vehicle` and `Gadget` implement it; the fields, queries and
  mutations of existing clients stay.
- Backend: `Equipment` owns `Tags` and `MaintenanceCycles`. `EquipmentCrud<TEquipment, TInput>` holds create,
  update and delete once; `VehicleCrud` and `GadgetCrud` state only what differs (the gadget's bicycle links, the
  bicycle's photo and activities). One `EquipmentDistanceDataLoader` serves both kinds, keyed by `EquipmentKey`
  (kind and id, because ids repeat across the tables).
- Frontend: one `EquipmentItem` type, one Relay inline fragment `garageEquipmentFields_item` on `Equipment`, and one
  `saveEquipment` / `deleteEquipment` entry point that dispatches on the kind in a single place.
- Other records that reference equipment (such as an Event) select the small inline fragment
  `equipmentPreview_item` (`lib/equipmentPreview.ts`: type name, id, brand, model, nickname, deactivation date) and
  label it with `equipmentLabel`.

## Consequences

### Positive

- A feature such as the Event link adds one `Equipment` reference in the API and one code path in the app.
- Validation and the common CRUD exist once.

### Negative / Trade-offs

- A foreign key to equipment is still two nullable columns with a check constraint, as for maintenance cycles.
  The Event link (`BikeId`, `GadgetId`, at most one, `ON DELETE SET NULL`) is implemented this way; the API takes
  `bikeId` or `gadgetId` and returns one `equipment: Equipment`, batched by `EventEquipmentDataLoader`.
- Fragment fields on an interface are typed optional in Relay's generated types when spread into a concrete type,
  so the shared fields are read through an `@inline` fragment instead.

## Implementation Notes

- Backend: `Athlify.Model/Common/Equipment.cs`; `Domain/Equipment/EquipmentInterfaceType.cs`, `EquipmentCrud.cs`,
  `EquipmentTotalsDataLoader.cs`; `Domain/Bikes/BikeCrud.cs`, `Domain/Gadgets/GadgetCrud.cs`.
- Frontend: `features/garage/garageEquipmentFields.ts`, `garageTypes.ts`, `useGarageMutations.ts`.
- Concept: [`data-model.md`](../../concept/data-model.md), [`GLOSSARY.md`](../../GLOSSARY.md#d--f).

> Naming note: `Vehicle` was renamed to `Bike` afterwards (`Bike`, `BikeCrud`, `Domain/Bikes/BikeResolvers.cs`); the decision above is unchanged.
