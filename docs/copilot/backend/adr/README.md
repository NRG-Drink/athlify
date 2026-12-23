# Backend Architecture Decision Records

Architecture Decision Records (ADRs) document significant, difficult-to-reverse
decisions concerning the Athlify backend. This directory is scoped to the
backend; frontend decisions belong in
[`../../frontend/adr/README.md`](../../frontend/adr/README.md).

The functional source of truth is
[`../../../concept/CONCEPT.md`](../../../concept/CONCEPT.md). Shared technical
decisions belong in the concept documents and must be
considered before creating a backend-specific ADR.

## Index

| ADR | Title | Status |
|---|---|---|
| [ADR-011](ADR-011-ef-core-migrations.md) | EF Core migrations for production; endpoint tests on InMemory and SQLite | Proposed |
| [ADR-013](ADR-013-admin-user-management.md) | Admin user management bypasses the Owner filter for `User` only and checks the role in the database | Proposed |
| [ADR-023](ADR-023-password-hashing.md) | Passwords are hashed with the ASP.NET Core PBKDF2 hasher and upgraded at login | Proposed |
| [ADR-024](ADR-024-first-run-setup.md) | First-run setup derives its state from the data and is protected by an in-memory setup token | Proposed |
| [ADR-025](ADR-025-seed-command-line-tool.md) | Sample data comes from a separate command line tool that clears areas, not markers | Proposed |
| [ADR-028](ADR-028-model-as-its-own-library.md) | The data model is its own library, shared by the API and the tools | Proposed |
| [ADR-032](ADR-032-opentelemetry-and-json-logs.md) | Telemetry goes through OpenTelemetry; the container logs JSON | Proposed |

The API style is a shared decision; see
[shared ADR-001](../../adr/ADR-001-graphql-api-contract.md). Ownership
enforcement, the value domains and the validation error contract are shared
decisions too ([ADR-009](../../adr/ADR-009-ownership-query-filters.md),
[ADR-010](../../adr/ADR-010-activity-and-event-value-domains.md),
[ADR-026](../../adr/ADR-026-mood-and-wind-as-integers.md),
[ADR-015](../../adr/ADR-015-validation-error-contract.md)). The backend
is under `src/backend/Athlify.Api/` and `src/backend/Athlify.Model/`. An implementation detail there is not an
accepted architectural decision until it is recorded here.

## When to write an ADR

Create an ADR only when all three conditions apply:

1. The decision is difficult or costly to reverse, such as a persistence
   strategy, authentication model, API/GraphQL contract, external integration
   boundary or deployment choice.
2. The reason is not obvious from the code and future contributors would
   otherwise need historical context.
3. There were meaningful alternatives and the trade-off influenced the choice.

Do not create an ADR for ordinary resolver changes, straightforward validation,
routine migrations or requirements already defined in the functional concept.
Those belong in the code, `AGENTS.md`, `SAD.md` or the technical concept
documents.

## Process

1. Use the next free number across all ADR directories (shared, frontend
   and backend share one sequence): `ADR-NNN-short-slug.md`.
2. Start with status `Proposed`.
3. Document context, considered options, decision and consequences.
4. Add the record to the index above.
5. Change the status to `Accepted` only after review by the project team.

Use the structure from the shared
[ADR template](../../../../.agents/skills/project-docs/references/adr-template.md).

## Binding rules

- An accepted ADR constrains future backend work in the same area.
- Do not silently edit the decision of an accepted ADR. Supersede it with a
  new ADR and link the predecessor.
- Changes to the API/GraphQL contract, data model, authentication or
  synchronization behaviour must be checked against the frontend context and
  shared technical documentation.
- The backend remains authoritative for authorization, ownership checks,
  persistence, calculated values and Wahoo synchronization.
- Never place credentials, access tokens or personal activity data in ADRs.

## Related documentation

- [`../SAD.md`](../SAD.md) — backend responsibilities and current status
- [`../PRD.md`](../PRD.md) — backend-relevant product scope
- [`../../../GLOSSARY.md`](../../../GLOSSARY.md) — shared project terminology
- [`../../../concept/CONCEPT.md`](../../../concept/CONCEPT.md) — shared technical decisions
- [`../../frontend/adr/README.md`](../../frontend/adr/README.md) —
  frontend-specific decisions
