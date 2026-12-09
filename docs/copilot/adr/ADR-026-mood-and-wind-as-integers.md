# ADR-026: Mood and wind are integers from 1 to 5

**Date**: 2026-12-06
**Status**: Proposed
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)
**Supersedes**: the `mood` and `wind` part of [ADR-010](ADR-010-activity-and-event-value-domains.md)

## Context

[ADR-010](ADR-010-activity-and-event-value-domains.md) made `mood` and `wind` enums with five names each. `effort` is an integer from 1 to 10. The Activities table, forms and calendar should offer one shared scale control for effort, mood and wind, and a numeric value can be sorted, filtered with ranges and charted without a name-to-order mapping.

## Options Considered

### Option 1: Keep the enums

- Pros: no migration; the names are readable in the database and in GraphQL.
- Cons: three different shapes (an enum, an enum and a number) for the same kind of rating; a scale control needs a hidden order for the names; a sixth level needs a schema and enum change.

### Option 2: Integers from 1 to 5

- Pros: one shape for all three ratings; the order is the value; the labels move to the frontend where the translations already live.
- Cons: a migration; the number alone does not say what it means (the frontend labels it); old URLs and Saved views that hold the names need a read-time upgrade.

## Decision

**Chosen**: Option 2.

- `mood`: 1 (very bad) to 5 (very good), optional.
- `wind`: 1 (calm) to 5 (stormy), optional.
- Both are `Int` in GraphQL and `integer` in PostgreSQL; the API rejects values outside 1 to 5 with `VALIDATION_ERROR`.
- The migration maps every stored name to its number (`VeryBad`/`Calm` is 1 up to `VeryGood`/`Stormy` is 5); `Down` maps back.
- The frontend keeps the labels and emoji per number in i18n and reads the old names (`wind=CALM`, a stored `mood` checklist of `GOOD`) as numbers, so existing URLs and Saved views keep working. Nothing in the stored view payloads is migrated (see [ADR-018](ADR-018-saved-views-as-opaque-jsonb.md)).

## Consequences

### Positive

- Effort, mood and wind share one shape and one scale control.
- Filters accept integer lists and sort in their natural order.

### Negative / Trade-offs

- Another client of the API has to know the meaning of the numbers.
- The unreleased `Down` migration is only exact for values that were valid before.

## Implementation Notes

- `Activity.Mood` and `Activity.Wind` are `int?` with `ActivityValidation.MinScale` and `MaxScale`; the migration is `MoodAndWindAsIntegers`.
- `upgradeLegacyScale` in `src/frontend/athlify/src/features/activities/activityFilters.ts` maps the old names.
