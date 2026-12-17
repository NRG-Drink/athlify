# ADR-019: Initial Dashboard presets are copied once into each user's own Saved views

**Date**: 2026-12-02
**Status**: Proposed
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)

## Context

Issue #132 replaces the fixed period buttons of the Dashboard with Presets.
Every user needs a useful set of Presets from the start (42 days, YTD, first
half, second half, full year, all data), without losing the ability to change them.
Presets are Saved views of the scope `Dashboard`, stored per user behind the
owner query filter ([ADR-009](ADR-009-ownership-query-filters.md),
[ADR-018](ADR-018-saved-views-as-opaque-jsonb.md)).

## Options Considered

### Option 1: Copy an initial set into each user's Saved views once

- Pros: Needs no new entity, query filter or API. Users delete or overwrite
  their copies freely, and nothing they do touches another user. Names are
  stored in the user's language.
- Cons: Later changes to the initial set do not reach existing users. The
  backend has to know the Dashboard payload (`search`, version 1).

### Option 2: Shared, immutable built-in Presets

- Pros: One definition for everyone; changes reach all users.
- Cons: Users cannot rename, change or delete them, which the issue asks
  for. It needs an ownerless entity or frontend constants, a merged list and
  special cases in the picker.

### Option 3: Ownerless default rows edited by administrators

- Pros: Central control over the defaults.
- Cons: A second entity, an admin API and UI, per-language names and a read
  path outside the owner filter, for a set that rarely changes.

## Decision

**Chosen**: Option 1 — copy the initial set once.

`InitialSavedViews` adds six Dashboard Saved views to a user in the same
transaction that creates the account (`createUser` and the development
provisioner), named in the user's language. The migration
`SeedInitialDashboardViews` adds them once for existing users. Nothing seeds
again, so a deleted Preset stays deleted.

## Consequences

### Positive

- Presets of different users never interact; the existing ownership, save,
  delete and user-deletion code applies unchanged.
- No schema, GraphQL or frontend change.

### Negative / Trade-offs

- Changing the initial set later reaches only new users unless another
  migration is written.
- The payload format is duplicated in the backend seeder and the frontend
  codec. A frontend test (`initialPresets.test.tsx`) pins the six strings.
- The initial names follow the language at creation time and do not change
  when the user changes the language.

## Implementation Notes

- Payload: `{"search":"period=<period>&group=<grouping>"}`, version 1. Each
  period has the grouping that gives a readable number of buckets: `42d` by
  `day`, `ytd`, `firstHalf` and `secondHalf` by `week`, `fullYear` by `month`
  and `all` by `year`.
- `InitialSavedViews.SaveNewUserAsync` runs inside the EF Core execution
  strategy (the Npgsql context retries), so the user and the Presets are
  saved or repeated together.
- `all` is a Dashboard period like the others: it starts before any data and
  ends today, so it stays correct over time. It also appears as a quick-range
  button until the buttons are removed.
