# Shared Architecture Decision Records

This directory contains accepted or proposed architecture decisions that
cross the frontend/backend boundary. Decisions specific to one area remain in
the relevant [`frontend ADRs`](../frontend/adr/README.md) or
[`backend ADRs`](../backend/adr/README.md).

## Index

| ADR | Title | Status |
|---|---|---|
| [ADR-001](ADR-001-graphql-api-contract.md) | GraphQL as the frontend/backend API contract | Proposed |
| [ADR-006](ADR-006-relay-global-ids.md) | Relay global IDs for all API entities | Proposed |
| [ADR-008](ADR-008-domain-data-model.md) | Domain data model: per-user tags, exclusive merges, separate equipment tables | Proposed |
| [ADR-009](ADR-009-ownership-query-filters.md) | Ownership enforced by EF Core query filters behind an `ICurrentUser` seam | Proposed |
| [ADR-010](ADR-010-activity-and-event-value-domains.md) | Fixed value domains for mood, effort, wind and Event type | Proposed |
| [ADR-026](ADR-026-mood-and-wind-as-integers.md) | Mood and wind are integers from 1 to 5 (supersedes the mood and wind part of ADR-010) | Proposed |
| [ADR-015](ADR-015-validation-error-contract.md) | Validation errors name the input field and a stable rule; the client translates them | Proposed |
| [ADR-016](ADR-016-equipment-usage-calculated-by-backend.md) | Equipment distance and maintenance status are calculated by the backend; mounted gadgets inherit bicycle distance (inheritance superseded by ADR-030) | Proposed |
| [ADR-017](ADR-017-bicycle-photo-storage-and-transport.md) | Bicycle photos use owner-scoped PostgreSQL storage and authenticated HTTP | Proposed |
| [ADR-035](ADR-035-processed-images-in-postgresql.md) | Images are processed on the server and stored in several sizes in PostgreSQL (supersedes the storage part of ADR-017) | Proposed |
| [ADR-036](ADR-036-image-reads-use-an-image-cookie.md) | Image reads are authenticated by an image-only cookie | Proposed |
| [ADR-018](ADR-018-saved-views-as-opaque-jsonb.md) | Saved views are stored per user as an opaque, frontend-versioned JSON payload in `jsonb` | Proposed |
| [ADR-019](ADR-019-initial-presets-seeded-per-user.md) | Initial Dashboard presets are copied once into each user's own Saved views instead of being shared built-ins | Proposed |
| [ADR-020](ADR-020-merged-activity-as-activity-row.md) | A merge is an activity row; its originals are hidden by a query filter (amends ADR-008, ADR-009) | Proposed |
| [ADR-021](ADR-021-wahoo-as-sync-provider.md) | Wahoo Cloud API replaces Strava as the synchronization provider | Proposed |
| [ADR-022](ADR-022-wahoo-integration.md) | Each user connects Wahoo with their own app credentials; frontend callback route, server encryption key | Proposed |
| [ADR-023](ADR-023-equipment-as-shared-abstraction.md) | Bicycles and gadgets are equipment in the API and the app; the tables stay separate (amends ADR-008) | Proposed |
| [ADR-027](ADR-027-activity-types-as-user-records.md) | Activity and Event types are per-user records and optional (supersedes the type parts of ADR-010) | Proposed |
| [ADR-029](ADR-029-playwright-end-to-end-tests.md) | Playwright runs a small end-to-end suite against the Compose stack | Accepted |
| [ADR-030](ADR-030-equipment-totals-from-linked-activities.md) | Equipment totals count only linked activities; mounting pre-fills activities (supersedes the inheritance rule of ADR-016) | Proposed |
| [ADR-032](ADR-032-one-view-envelope-and-three-state-layers.md) | One saved-view envelope and three state layers for all data pages (extends ADR-018 and ADR-019) | Proposed |
| [ADR-034](ADR-034-starlight-help-site-on-github-pages.md) | The user help is a Starlight site in `help/`, published to GitHub Pages | Proposed |

## When to create an ADR

Create a shared ADR only when all of these conditions apply:

1. The decision is difficult or costly to reverse.
2. Meaningful alternatives were considered.
3. The decision affects both frontend and backend, or a shared contract,
   domain model, security rule or deployment boundary.

Do not create an ADR for routine documentation edits, straightforward
validation, or requirements already defined by the concept.

## Lifecycle

- New records start as `Proposed`.
- An `Accepted` ADR constrains future work.
- Never silently rewrite an accepted decision.
- Supersede an accepted decision with a new numbered ADR and link both
  records.
- Keep credentials, tokens and personal activity data out of ADRs.

## Naming

Use `ADR-NNN-short-slug.md` with sequential zero-padded numbers. Numbers form
one sequence across the shared, frontend and backend ADR directories, so each
number is unique repository-wide. Each record
should contain context, options considered, decision, consequences and
implementation notes. Use the structure from the
[ADR template](../../../.agents/skills/project-docs/references/adr-template.md).

## Related context

- [`../README.md`](../README.md) — AI documentation hierarchy
- [`../../concept/CONCEPT.md`](../../concept/CONCEPT.md) — functional source of truth
- [`../frontend/adr/README.md`](../frontend/adr/README.md) —
  frontend-specific decisions
- [`../backend/adr/README.md`](../backend/adr/README.md) —
  backend-specific decisions
