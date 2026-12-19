# ADR-011: EF Core migrations for production; endpoint tests on InMemory and SQLite

**Date**: 2026-10-07
**Status**: Proposed
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)

## Context

The Body-Stats prototype created its PostgreSQL schema with
`EnsureCreated`, which cannot change an existing database. The domain model
now has about twenty tables, and every later feature (authentication, Strava
synchronization, analytics) will change it. Endpoint tests use EF Core InMemory
for provider-independent behavior and SQLite for relational behavior. InMemory
does not enforce unique indexes,
check constraints or foreign keys; SQLite does. The test hosts create their
schemas from the model rather than applying PostgreSQL-specific migrations.

## Options Considered

### Option 1: Keep `EnsureCreated` and recreate the database on every change

- Pros: No migration files.
- Cons: Every schema change deletes all data; impossible once real data
  exists.

### Option 2: EF Core migrations; tests use InMemory and SQLite

- Pros: Schema changes are versioned and applied at startup; relational
  constraints and SQL translation can be exercised without Docker or a server.
- Cons: SQLite does not prove PostgreSQL-specific migration, locking, isolation
  or error behavior; rules must also be checked in application code.

### Option 3: EF Core migrations; tests on PostgreSQL

- Pros: Tests cover the production provider's constraints and migrations.
- Cons: Every test run requires a PostgreSQL server and provider-specific test infrastructure.

## Decision

**Chosen**: Option 2 — EF Core migrations for PostgreSQL production, tests on
InMemory and SQLite, with no PostgreSQL server required by the test suite.

The API applies pending migrations at startup (`MigrateAsync`) in production. This is the default (`Database:AutoMigrate` is `true`); an operator can set it to `false` to apply migrations separately.
InMemory tests use `EnsureCreated`; relational tests use SQLite `EnsureCreated`
from the model. `MigrationsMatchModelTests` compares the model and migration
snapshot offline, but does not prove that a migration applies to PostgreSQL.
Every domain rule is enforced in application code before saving; database
constraints remain a second line of defence in production.

## Consequences

### Positive

- Schema changes no longer destroy data.
- The fast test loop without Docker is kept.

### Negative / Trade-offs

- The routine test suite does not verify PostgreSQL constraint or migration
  execution, PostgreSQL-specific concurrency, or provider-specific error codes.
- `ExecuteUpdate` and `ExecuteDelete` cannot be exercised by the InMemory
  provider; use SQLite tests when relational query behavior is needed.
- A database created by the prototype's `EnsureCreated` must be deleted once.

## Implementation Notes

- Migrations live in `src/backend/Athlify.Model/Database/Migrations/`
  ([ADR-028](ADR-028-model-as-its-own-library.md)); create
  them with `dotnet ef migrations add <Name> --project Athlify.Model
  --output-dir Database/Migrations` from `src/backend/` (the `dotnet-ef` tool
  is pinned in `src/backend/dotnet-tools.json`; run `dotnet tool restore`
  first).
- `Database/DesignTimeDbContextFactory.cs` lets `dotnet ef` build the model
  without the Aspire connection string.
- Until the first release, the history may be squashed into
  `InitialDomainModel`; after that, migrations are only added.
