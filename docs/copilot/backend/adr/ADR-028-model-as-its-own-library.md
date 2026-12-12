# ADR-028: The data model is its own library, shared by the API and the tools

**Date**: 2026-12-12
**Status**: Proposed
**Deciders**: Marco Ebneter (pending team review)

## Context

The seed tool ([ADR-025](ADR-025-seed-command-line-tool.md)) needs the entities
and `AthlifyDbContext`, which lived in the web project `Athlify.Api`. The project
reference brought the whole application with it: ASP.NET Core, Hot Chocolate,
Aspire and SkiaSharp, the API's `appsettings*.json` in the tool's output, and two
`Program` classes in the test project.

## Options Considered

### Option 1: Extract a model library referenced by both

- Pros: The tool depends on the model only; names and files no longer overlap.
- Cons: A large move of files and namespaces.

### Option 2: Keep the reference and work around each leak

- Pros: No move.
- Cons: Every new API setting or package reaches the tool.

### Option 3: Seed through the GraphQL API

- Pros: No project reference.
- Cons: Needs a running API and a login, and backdating, clearing and counting
  would need API support.

## Decision

**Chosen**: Option 1.

- `Athlify.Model` holds the entities, `AthlifyDbContext`, the entity
  configurations, the migrations, `ICurrentUser` and the rules the tools reuse
  (`ActivityMerging`, `InitialTagsAndTypes`). `Athlify.Api` and `Athlify.Seed`
  reference it; `Athlify.Seed` no longer references `Athlify.Api`.
- Client input records, validation, GraphQL types, resolvers, endpoints,
  authentication and Wahoo synchronization stay in `Athlify.Api`. The length and
  precision limits that the database columns use are constants of the entities.
- The model throws `DomainException` with an error code. The API's
  `DomainExceptionErrorFilter` turns it into the GraphQL error with the same code
  and message.
- The model references `HotChocolate.Types` for one attribute, `[ID]` on
  `Entity.Id`. The generated filter inputs treat the id as a Relay global ID only
  when the attribute is on the property. It brings no web dependency.
- The tests of the seed tool are their own project, `Athlify.Seed.Tests`.

## Consequences

- Dependencies point one way: `Athlify.Api` and `Athlify.Seed` use
  `Athlify.Model`, and each test project uses one of the two.
- Migrations are created with
  `dotnet ef migrations add <Name> --project Athlify.Model --output-dir Database/Migrations`.
  The migration ids and the database are unchanged; this replaces the location
  named in [ADR-011](ADR-011-ef-core-migrations.md).
- The container build restores `Athlify.Model` together with `Athlify.Api`.
- The GraphQL schema is unchanged.
