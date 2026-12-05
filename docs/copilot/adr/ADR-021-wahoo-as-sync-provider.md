# ADR-021: Wahoo Cloud API replaces Strava as the synchronization provider

**Date**: 2026-12-05
**Status**: Proposed
**Deciders**: Athlify team (pending review)

## Context

The concept planned a Strava synchronization. When the project started, the Strava API was free to use. Strava now
requires a paid subscription to create an API application
([Getting Started](https://developers.strava.com/docs/getting-started/), checked 2026-12-05). Athlify is a school
project without a budget, so it cannot depend on a paid API. The synchronization was not built yet.

## Options Considered

### Option 1: Keep Strava and pay for a subscription

- Pros: Concept unchanged; rides from any device; bicycles can be imported.
- Cons: Recurring cost for a school project, for developers and for every operator who registers an application.

### Option 2: Wahoo Cloud API

- Pros: Currently provided at no charge
  ([API agreement](https://eu.wahoofitness.com/wahoo-api-agreement)); OAuth2 and a sandbox with documented limits.
- Cons: Access must be requested and approved; only rides from Wahoo devices and apps; no bicycle data found;
  deletion, caching and attribution rules; Wahoo may charge or revoke later.

### Option 3: No synchronization, or manual file import

- Pros: No external dependency or terms.
- Cons: Loses a Must Have, or adds manual work per ride.

## Decision

**Chosen**: Option 2.

- Synchronization is manual and imports cycling rides only; bicycles are not imported and are assigned in Athlify.
- A ride is imported once; later synchronizations never change or revive it. Likely duplicates are reviewed first.
- Disconnecting keeps the imported rides.
- The backend accesses Wahoo through a replaceable client; tests replace it with a scripted client.

## Consequences

### Positive

- No cost, and the activity model (including elapsed time) stays as it is.

### Negative / Trade-offs

- Riders without a Wahoo device or app get no synchronization; manual entry remains.
- The agreement requires deleting a user's personal data when authorization is revoked. Keeping imported rides goes
  against this; the team accepted the risk for a school project. It must be reconsidered before any other use.
- The agreement does not allow modifying Wahoo's data. Athlify keeps imported rides fully editable like every other
  activity, accepting the same risk.
- Approval by Wahoo is not guaranteed, and the live behavior is unverified until a sandbox application exists.

## Implementation Notes

- "Strava" in earlier ADRs ([ADR-008](ADR-008-domain-data-model.md), [ADR-009](ADR-009-ownership-query-filters.md),
  [ADR-016](ADR-016-equipment-usage-calculated-by-backend.md), [ADR-020](ADR-020-merged-activity-as-activity-row.md))
  now means the synchronization provider; their decisions are unchanged.
- The unused Strava placeholders were renamed or removed with the Wahoo connection. How a user connects is decided in
  [ADR-022](ADR-022-wahoo-integration.md).
- References: [API reference](https://cloud-api.wahooligan.com/),
  [developer page](https://developers.wahooligan.com/cloud),
  [concept](../../concept/CONCEPT.md#34-wahoo-synchronization).
