# Athlify Backend – Software Architecture Document

**Project**: Athlify
**Last Updated**: 2026-10-21
**Version**: 1.0

## Overview

Athlify's backend is the authoritative service for personal cycling data,
domain calculations, synchronization and the frontend API contract. It
provides owner-scoped GraphQL, authenticated sessions and bicycle and gadget photo HTTP
endpoints and the Wahoo synchronization. It has no analytics module yet; the
frontend computes the Dashboard.

## Architecture Style

The backend is a modular monolith with one folder per domain area under
`Domain/`, a shared EF Core DbContext as the data-access boundary and Hot
Chocolate resolvers as the GraphQL layer. Authenticated sessions and
owner-scoped data access are implemented; analytics remain a future module.

## Technology Stack

| Layer | Technology | Rationale |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite and Relay | The frontend calls this API |
| Backend | ASP.NET Core (.NET 11) with Hot Chocolate GraphQL 16.8 | API style proposed in [shared ADR-001](../adr/ADR-001-graphql-api-contract.md) |
| Database | PostgreSQL through EF Core 10 and Npgsql (Aspire); EF Core InMemory and SQLite in tests | Schema through EF Core migrations, applied at startup by default (`Database:AutoMigrate` is on unless set to `false`) ([ADR-011](adr/ADR-011-ef-core-migrations.md)) |
| Tests | TUnit 1.x with `TUnit.AspNetCore` | Endpoint tests against `/graphql`; see [Test hosts](#test-hosts) |
| Auth | Backend-owned authentication and authorization; ownership through EF Core query filters ([ADR-009](../adr/ADR-009-ownership-query-filters.md)) | Development also provisions local users |
| Hosting | Docker Compose | Production uses `db` and combined `app` services; the app serves GraphQL and static frontend assets, while Aspire remains the development host |

## System Components

```mermaid
flowchart TD
    FE[Frontend] --> API[Hot Chocolate GraphQL API]
    API --> DOMAIN[Domain modules and persistence]
    DOMAIN --> WAHOO[Wahoo synchronization]
```

## Scope

This document describes the technical context for changes to the repository. The functional big picture is in [`../../concept/CONCEPT.md`](../../concept/CONCEPT.md); technical decisions are listed in the concept documents.

## Current repository state

```text
src/backend/
├── Athlify.slnx                    # solution (model, API, seed tool, tests)
├── dotnet-tools.json               # pinned dotnet-ef tool
├── Athlify.Api/
│   ├── Program.cs                  # only calls the Add…/Use…/Map… extension methods below
│   ├── Database/                   # DbContext (not pooled), DatabaseOptions, startup migration, DatabaseSchema
│   ├── Hosting/                    # exception handler with problem details, GraphQL server and limits, frontend dev CORS, health endpoints, search engine blocking
│   ├── Domain/
│   │   ├── DomainServiceExtensions.cs  # calls each area's <X>ServiceExtensions
│   │   ├── Common/                 # DomainGraphQLException, the DomainException error filter, ValidationErrors, UserLists, extensions
│   │   ├── Equipment/              # shared by bicycles and gadgets: EquipmentCrud, validation, totals (ADR-023)
│   │   ├── Images/                 # all image code: bicycle and gadget photo endpoints, processing, photo id loader (issue #345)
│   │   ├── Users/                  # DevelopmentCurrentUser, provisioner, `me`, user management
│   │   ├── Body/                   # Body-Stats and their note
│   │   ├── Tags/  Bikes/  Gadgets/  Activities/  Events/
│   │   ├── Maintenance/            # maintenance cycles, due rule, urgency-ordered list
│   │   ├── SavedViews/             # Saved views and Presets with an opaque jsonb payload
│   │   └── Wahoo/                  # credentials, OAuth connection, encryption, ride sync/import, Wahoo client (ADR-022)
│   └── Properties/                 # launchSettings.json (http://localhost:5095), ModuleInfo.cs
├── Athlify.Seed/                   # command line tool for sample data (seed, clear, status, interactive screen), ISeeder per area
├── Athlify.Model/                  # entities, AthlifyDbContext, configurations, migrations, ICurrentUser (ADR-028)
├── Athlify.Api.Tests/              # TUnit endpoint tests using InMemory and SQLite; no PostgreSQL test server
└── Athlify.Seed.Tests/             # TUnit tests of the seed tool on SQLite
```

- Target framework: `net11.0`, with nullable reference types and implicit
  usings enabled.
- Configuration: every section has an options class with a `SectionName`
  constant (`DatabaseOptions`, `JwtOptions`, `SignInLimitOptions`,
  `PasswordPolicyOptions`, `WahooOptions`, `DevelopmentUserOptions`),
  registered with `AddOptions<T>().BindConfiguration(T.SectionName)`,
  validated at start where it has rules, and read through `IOptions<T>`. The
  only value read directly is the `POSTGRES_PASSWORD` environment variable,
  which Docker Compose shares with the database container
  (`Database/DatabaseServiceExtensions.cs`).
- Hot Chocolate source generation: `[QueryType]` / `[MutationType]` static
  partial classes are registered through `AddTypes()`, which is generated
  from `[assembly: Module("Types")]`.
- Each domain area has an entity, an `…Input` record, validation, a
  keyset-paged list query, create/update/delete mutations and a `node(id:)`
  resolver. Lists, mutation results and `node(id:)` are shaped by the
  GraphQL selection through `QueryContext<T>`, so nested selections such as
  an activity's bicycle with its tags are always loaded. The operations are
  listed in [`api-design.md`](../../concept/api-design.md).
- Models and inputs are separate. The **entity** is the stored model and also
  the GraphQL output type, so filtering, sorting, paging and `QueryContext`
  projection run on the EF query; it lives in `Athlify.Model`
  ([ADR-028](adr/ADR-028-model-as-its-own-library.md)) and carries no API
  attributes except `[ID]` on `Entity.Id`. The **input** (`XInput`) is the only write model. How the API
  shows an entity (Relay node, hidden fields, filters) is configured in its
  `XObjectType` class. Output DTOs are only added where the data is not an
  entity, such as the future Dashboard results. Every file holds one type, and
  each area uses the same file name suffixes, described in
  [`CODE-STRUCTURE.md`](CODE-STRUCTURE.md). Bicycles and gadgets share the unmapped `Equipment`
  base, the GraphQL interface `Equipment`, `EquipmentCrud` and
  `EquipmentTotalsDataLoader`
  ([ADR-023](../adr/ADR-023-equipment-as-shared-abstraction.md)).
- Ownership: `AthlifyDbContext` hides other users' records with the named
  query filter `Owner` and assigns new records to the signed-in user. The user
  comes only from `ICurrentUser`; runtime authentication registers
  `CurrentUserFromHttpContext`, which reads the user id from the validated
  principal. Development startup provisions local accounts
  ([ADR-009](../adr/ADR-009-ownership-query-filters.md)).
- Sign-in limit: `SignInLimiter` (singleton, in memory) counts failed
  `POST /auth/login` attempts per account and client address and per client
  address, and wrong setup tokens per address. An attempt is counted before the
  password is verified and taken back when it was right, so parallel guesses
  cannot pass the limit. ASP.NET Core's rate limiting middleware is not used: it
  counts every request and cannot see the user name.
- Activities are soft deleted (`NotDeleted` filter). The originals of a merged
  activity are hidden by the `NotMergeMember` filter
  ([ADR-020](../adr/ADR-020-merged-activity-as-activity-row.md)).
  `averageSpeed`, and the sums and elapsed time of a merged activity, are
  calculated by the domain code and stored.
- Garage distances and maintenance status are calculated on read and never
  stored ([ADR-016](../adr/ADR-016-equipment-usage-calculated-by-backend.md)).
  - The fields: `Bike.totalDistance`, `Bike.totalTime`, `Gadget.totalDistance`,
    `Gadget.totalTime` and
    `MaintenanceCycle.distanceSinceService`, `daysSinceService` and `status`.
  - `MaintenanceProgressQuery` calculates the progress of a selection of
    cycles. The database sorts the rides into the periods between the service
    days and sums them, one query for bicycles and one for gadgets. The DataLoader,
    `maintenanceCycles` and `dueMaintenanceCycleCount` use it, so the due rule
    exists once.
  - `maintenanceCycles` cannot be ordered by the database: `MaintenancePaging`
    sorts and pages the calculated values in memory, and only the page's
    records are then loaded with the GraphQL selection. It puts the page's
    progress into the DataLoader's cache, so it is not calculated twice.
  - Loading: class-based GreenDonut DataLoaders, keyed by bicycle, gadget and
    cycle id and registered in `Hosting/GraphQLServiceExtensions.cs`, batch each field type for a
    whole list. Each batch opens its own DI scope and `AthlifyDbContext`, so
    it never shares the request context with sibling root fields; the owner
    filter still applies through `ICurrentUser`.
  - `EquipmentUsageQuery` sums distance and time per bicycle and gadget in the
    database; it loads no activity rows.
  - The rules live in the pure classes `EquipmentUsage` (a bicycle or gadget
    counts exactly the activities that link to it; mounting changes no total,
    [ADR-030](../adr/ADR-030-equipment-totals-from-linked-activities.md)) and
    `MaintenanceDueCalculator`. `EquipmentTotalsDataLoader` batches distance
    and time per list. The migration `LinkMountedGadgetsToActivities` linked
    each gadget to the activities it had inherited.
  - "Today" comes from `TimeProvider`.
- `Image` is an owner-scoped record with a nullable unique `BikeId`,
  `GadgetId` or `AvatarUserId` (exactly one, by check constraint) and one `ImageVariant` per size.
  Bikes and gadgets expose only the batched `photoId`
  (`PhotoIdDataLoader`). `ImageProcessor` orients, resizes and encodes WebP,
  two images at a time; `ImageStore` replaces and removes; `ImageEndpoints`
  serves `PUT` and `DELETE` per owner and `GET /api/images/{imageId}`, which
  only the `ImageCookie` scheme may read. An upload may
  have at most 20 MiB, a fixed limit. Avatars use `/api/users/me/avatar`; only they
  may also be read by an Administrator. Owner and account deletion remove the image
  explicitly for InMemory test parity; PostgreSQL also cascades.
  `ImageUploadReader` (`Domain/Images/`) holds the shared body reading, size,
  type and image validation and the private image headers, so both endpoint
  sets give the same errors. Resizing, variants and metadata stripping do not
  exist for either kind: images are stored as uploaded.
- `updateMe` (`Domain/Users/UserMutation.cs`) is the self-service mutation for
  first name, last name, language, the Body-Stats chart measurements and
  password. A field left out stays unchanged. `User.BodyStatsChartMetrics` is a
  `text[]` column (empty by default); `UpdateMeValidation` accepts only known
  body-stats keys, each once, and not an empty list. The target is always `ICurrentUser`; the input has no id, role or
  username. A password change verifies the current password
  (`CURRENT_PASSWORD_INCORRECT`) and revokes all refresh tokens of the user in
  the same `SaveChanges`.
- User management (`Domain/Users/UserAdminQuery.cs`, `UserAdminMutation.cs`,
  `UserAdminRules.cs`, `UserDataDeletion.cs`) offers `users`, `createUser`,
  `updateUser`, `resetUserPassword` and `deleteUser` to Administrators
  ([ADR-013](adr/ADR-013-admin-user-management.md)). `AdminUsers.All` is the
  single place that ignores the `Owner` filter, for `User` only;
  `AdminUsers.RequireAdminAsync` reads the caller's role from the database and
  rejects others with `FORBIDDEN`; the `[Authorize(Roles)]` attribute on the same
  operations refuses a token without the Admin claim first (`AUTH_NOT_AUTHORIZED`). The username cannot be changed after
  creation. Every new password, set by an Administrator or changed through `updateMe`, is checked by `PasswordPolicy` (`Domain/Auth/PasswordPolicy.cs`): 8 to 200 characters by default, configured under `PasswordPolicy`, and the limit is returned with the error. Rules: an
  Administrator cannot change their own role (`CANNOT_CHANGE_OWN_ROLE`), the
  last Administrator cannot be demoted (`LAST_ADMIN`), a duplicate username is
  `USERNAME_TAKEN`. A role change revokes the target's refresh tokens
  (`RoleChanged`), a password reset does so too (`PasswordChanged`).
  `deleteUser` removes the user with everything they own in one `SaveChanges`:
  `UserDataDeletion` finds every `IOwned` entity through the model and removes
  its rows with all query filters off, so soft-deleted activities go too.
  PostgreSQL would cascade through the foreign keys,
  but the InMemory tests have no foreign-key actions. Nobody can delete their
  own account (`CANNOT_DELETE_SELF`), which also keeps the last Administrator. Role
  changes and deletions run through one serializable-transaction helper
  (`InSerializableTransactionAsync`) that re-reads the caller's role on every
  attempt, so two Administrators demoting or deleting each other at the same
  moment leave exactly one.
- Validation rejects invalid input with `VALIDATION_ERROR`, with the input
  field in `extensions.field` where one applies, a stable `extensions.rule`
  for every rule other than "required" and the limit as a further extension
  (for example `maxLength`); `ValidationErrors` (`Domain/Common/ValidationErrors.cs`)
  builds these errors and validators keep their rule ids as public constants
  ([ADR-015](../adr/ADR-015-validation-error-contract.md),
  [API errors](../../concept/api-design.md)); a missing user
  gives `NOT_AUTHENTICATED`. Every rule is checked in application code; SQLite
  tests cover relational constraints, while PostgreSQL-specific migration and
  isolation behavior are not tested by the suite.
- The first-run setup (`GET /auth/setup/status`, `POST /auth/setup`, anonymous)
  creates the first Administrator while none exists
  ([ADR-024](adr/ADR-024-first-run-setup.md)). `SetupState` (singleton) keeps the
  initialized flag, which only changes from false to true, and the in-memory
  setup token; `FirstAdminCreator` saves the user and the initial presets in one
  transaction after a PostgreSQL advisory lock and a recheck. It is
  initialized at every start, also with `Database:AutoMigrate` off.
- With `Database:AutoMigrate` off, `DatabaseSchema` logs the pending migrations
  as an error at startup, and `/health/ready` answers `503` until none are left.
- With it on, the API applies pending migrations at startup and, only in the
  `Development` environment, provisions the development Administrator and a
  regular development user (`user`/`user`) on every start. Sample data is never written at startup: the command line tool
  `Athlify.Seed` ([ADR-025](adr/ADR-025-seed-command-line-tool.md), usage in
  [`SEEDING.md`](../../SEEDING.md)) inserts, clears and counts random Events, Activities (with tags; merged
  activities with hidden originals), Garage equipment (bicycles, one of them
  deactivated, gadgets and maintenance cycles; assigned to activities without a
  bicycle) and Body-Stats for the user named by `--user`. The profile `help` inserts one planned
  season instead, which every picture and example of the help site shows. It runs against any
  PostgreSQL connection, uses `AthlifyDbContext` with the target user as current
  user, skips areas that already have rows and refuses non-local hosts without
  `--force`. Its `seed`, `clear` and `status` commands and the interactive screen
  (Terminal.Gui, opened by `tui` or without a command) are two adapters over
  `SeedOperations`, which resolves the connection (argument, name in the
  untracked `appsettings.json`, environment variable, saved default), the target
  and the areas, applies `TargetGuard` and requires explicit approval for
  destructive operations.
- Authenticated sessions and owner-scoped access are implemented. Backend
  Dashboard analysis is not.
- `WahooSync` previews and imports rides. It reads all pages through
  `WahooConnections.CallAsync`, lets `WahooImportPlanner` (no I/O) map them and
  find possible duplicates, and saves one import in a single `SaveChanges`.
  Known rides include soft-deleted and merged-away activities and the skipped
  ones. Every attempt records time, status and error code on the connection.
- Users connect Wahoo with their own app credentials
  ([ADR-022](../adr/ADR-022-wahoo-integration.md)). `WahooConnections` is the
  only module that decrypts secrets and tokens; it refreshes tokens under a
  per-user lock and calls Wahoo through `IWahooApi` (`HttpWahooApi`; tests
  replace it with a scripted client). The user can check the connection on request
  (`CheckAsync`): a revoked grant, unreadable tokens or a grant of another
  Wahoo account removes the connection, while Wahoo outages and rate limits
  change nothing. The HTTP client logs nothing, so no token
  reaches the logs. Deleting a user deauthorizes outside the delete
  transaction, because that transaction may be retried.

## Backend responsibility

The backend is authoritative for authentication, authorization, ownership checks, persistence, domain calculations, Wahoo synchronization and the API/GraphQL contract. The frontend must not replace these rules.

## Target architecture

The application should grow into clearly separated domain areas:

1. Authentication and user assignment
2. Activities and Wahoo synchronization
3. Dashboard and analyses
4. Garage with bicycles, gadgets, their photos and maintenance
5. Body-Stats
6. Events

Each area should separate domain logic, data access and presentation so that personal data is protected by the user context. The concrete folder structure and API design will be defined with each feature; do not introduce unjustified abstractions in advance.

## Key Components

### GraphQL API

- **Responsibility**: Expose validated queries and mutations for frontend
  consumers.
- **Interfaces**: Hot Chocolate schema and resolver contract.
- **Data ownership**: No independent ownership; delegates to domain and
  persistence boundaries.

### Domain modules

- **Responsibility**: Enforce ownership, calculations, synchronization and
  domain invariants for Activities, Dashboard, Garage, Body-Stats and Events.
- **Interfaces**: Resolvers per area plus small domain modules where rules
  span records (for example `ActivityMerging`, `LinkExtensions`).
- **Data ownership**: Personal domain records belong to one user context.

### Persistence

- **Responsibility**: Store domain records and synchronization state.
- **Interfaces**: `AthlifyDbContext` (EF Core 10, PostgreSQL); no repository
  layer on top.
- **Data ownership**: Durable personal records and external identifiers.

### Test hosts

`Athlify.Api.Tests` (and `Athlify.Seed.Tests`, on SQLite only, for the seed tool)
uses EF Core InMemory for provider-independent resolver
and endpoint behavior and SQLite in memory for relational behavior. No test
requires a PostgreSQL server:

| Host | Use for |
| --- | --- |
| `MyWebApplicationFactory` (EF Core InMemory) | Resolver and endpoint logic; ignores transactions, constraints and foreign-key actions |
| `SqliteWebApplicationFactory` (relational, in memory) | Relational endpoint tests: unique indexes, foreign keys, SQL translation and transactions through the execution strategy; the schema comes from the model because the migrations are specific to PostgreSQL |
| `AuthApiFactory` (SQLite, in memory) | Authentication endpoint tests with their own seeded fixture and SQLite connection lifecycle |

The suite does not directly test PostgreSQL row locks, advisory locks,
serializable conflict retries or provider-specific error codes. PostgreSQL
remains the production provider; SQLite is not evidence of provider
portability. `MigrationsMatchModelTests` compares the model with the migrations
without opening a database connection, so a model change without a migration
fails the suite, but it does not prove a migration applies to PostgreSQL.

## Data rules

- Every personal entity has a unique owner.
- Queries, mutations and synchronizations must respect the owner context.
- Activities distinguish between manual and synchronized data.
- Calculated values such as average speed are never inputs. TSS is an optional input (0 to 10000) until Athlify calculates it.
- Deleted synchronized Activities must not be unexpectedly reactivated by a later sync.
- Gadgets can be assigned to multiple Activities; a bicycle is optionally assigned to an Activity.
- A merged activity retains its original Activities traceably (hidden, not deleted); an Activity belongs to at most one merge.
- Tags are managed per user and shared by Activities, bicycles, gadgets and Events.
- An Event links to at most one piece of equipment through the nullable `BikeId` or `GadgetId`
  (check constraint, `SET NULL` on delete, cleared explicitly in `BikeCrud` and `GadgetCrud`); the GraphQL
  field `Event.equipment` is resolved by `EventEquipmentDataLoader`.
- Activity types and Event types are per-user records and optional on a record
  ([ADR-027](../adr/ADR-027-activity-types-as-user-records.md)). Tags and types share name, alphabetical order and the unique rule (`UserListEntry`, `UserLists`). `NewUserSetup`
  seeds the initial set and the Initial presets in one transaction for every way
  an account is created. Deletes unlink explicitly, because the in-memory test
  provider has no foreign key actions.
- Saved views and Presets are stored per user with an opaque `jsonb` payload;
  the backend validates only its shape and size, never its fields
  ([ADR-018](../adr/ADR-018-saved-views-as-opaque-jsonb.md)).
- `updateSavedView` changes a Saved view by id and optionally its name in the
  same save, so a rename is not mistaken for a new view; a taken name is reported as
  `NAME_TAKEN` (also for a concurrent unique violation).
- A Saved view has an optional `Color` (`TagColor`), changed only by
  `setSavedViewColor`; `saveSavedView` takes it from the input for a new view.
- A Saved view has a `Position` in the user's order of its scope, not part of
  the schema or the payload. `savedViews` sorts by it, then by creation, so rows
  from before the column keep their order; a new view gets the highest position
  plus one. `reorderSavedViews` writes the positions of the listed ids and puts
  the rest after them; unknown, repeated and foreign ids are ignored.
- `InitialSavedViews` copies the six Initial presets into a new user's Saved
  views in the same transaction that creates the user (`createUser` and the
  development provisioner); the migration `SeedInitialDashboardViews` did so
  once for existing users. They are written in version 2 of the Dashboard
  payload, with the default table columns and chart;
  `UpgradeInitialDashboardViews` rewrote the presets that were still exactly as
  seeded and left renamed or changed ones alone
  ([ADR-019](../adr/ADR-019-initial-presets-seeded-per-user.md)).
- The target entities and relationships are defined in the ERD in
  [`data-model.md`](../../concept/data-model.md#entity-relationship-diagram)
  ([ADR-008](../adr/ADR-008-domain-data-model.md)).

## API contract

The contract must define clear queries/mutations, input validation, return data and error cases for Activities, Dashboard, Garage, Body-Stats and Events. Schema or input changes are reconciled with the frontend Copilot context and the technical documents under `../../concept/`.

### Search engine blocking

`UseSearchEngineBlocking` (`Hosting/SearchEngineBlockingExtensions.cs`) registers a middleware before authentication that sets
`X-Robots-Tag: noindex, nofollow, noarchive` in `Response.OnStarting`, so
errors, 401 answers and static files carry it too. `robots.txt` is a static
file of the frontend build served from `wwwroot`.

### Frontend files

`UseFrontendFiles` and `MapSpaFallback` (`Hosting/FrontendFilesExtensions.cs`)
serve the frontend build. The SPA fallback serves `index.html` only for
extension-less paths outside `/api` and `/graphql`
(`FrontendFilesExtensions.SpaFallbackPattern`); a missing file such as
`/sitemap.xml` or an unknown `/api/*` path answers 404. `index.html`, `sw.js`
and `manifest.webmanifest` keep their names across releases, so they are sent
with `Cache-Control: no-cache` and a deploy reaches browsers on their next
visit ([frontend ADR-031](../frontend/adr/ADR-031-installable-app-shell-without-offline-data.md)).
Files under `/assets` have a content hash in their name and are sent with
`Cache-Control: public, max-age=31536000, immutable`.

### Response compression

`UseAthlifyResponseCompression` (`Hosting/ResponseCompressionExtensions.cs`)
compresses frontend files and GraphQL responses with zstd, Brotli or gzip, also over
HTTPS. GraphQL authenticates with a `Bearer` header, which another site cannot
make the browser send, so BREACH does not apply. `/auth` answers to a cookie
and returns tokens; it stays uncompressed.

## Integration boundaries

Wahoo is an external source ([ADR-021](../adr/ADR-021-wahoo-as-sync-provider.md)). Synchronization must explicitly handle duplicate, deletion and error cases. External IDs must not be confused with internal IDs. Credentials or tokens do not belong in source code, documentation, fixtures or logs.

## Data Flow

Authenticated frontend requests enter through the GraphQL API, are checked
against the logged-in owner context, and are handled by the relevant domain
module and persistence boundary. Wahoo data enters through synchronization,
where external identifiers, duplicate handling, deletions and errors
are reconciled before records are exposed to the frontend.

## External Integrations

| Service | Purpose | Authentication |
| ------- | ------- | -------------- |
| Wahoo | Connect an account and import cycling rides | OAuth2 with each user's own app credentials, managed by the backend |

## Security Model

Authentication is required for personal areas. Authorization is not only a UI concern: every server-side query and mutation must check the user reference. Administrators have the same personal-area access as regular users and can
additionally manage user accounts. Administrator privileges must not expose
other users' personal data outside explicitly authorized user-management
operations.

`HashService` hashes and verifies passwords, including the earlier unsalted
format, and `PasswordUpgrade` rewrites an outdated hash after a successful
login ([ADR-023](adr/ADR-023-password-hashing.md)). A login stores its session
only while the verified password is still current, and `PasswordChangeCommit`
saves a changed or reset password and revokes sessions in one transaction. A
user's own change is dropped if the password was changed since it was verified.
The setup token has 256 bits and is compared in constant time; wrong tokens still
count towards the address limit below.

### Sign-in limit

`SignInLimiter` guards `POST /auth/login` and `POST /auth/setup`. Every allowed
attempt is counted as a failure **before** the password or token is checked, and
the count is taken back afterwards if it was not one.

- The limits are 5 failures per account and client address and 30 per client
  address. Once one is reached, further attempts answer `429` with `Retry-After`
  and are neither checked nor counted.
- A right password takes the attempt back from the address and clears the
  account's failures. A server error during a login takes it back from both.
- A window starts with the first counted attempt and lasts 15 minutes. A block
  ends with its window; rejected attempts do not extend it.
- A setup attempt has no account and counts for the address only. After the setup
  is complete, `/auth/setup` answers `409` without counting.
- There is no limit per account alone. An IPv6 `/64` network counts as one
  address.
- `IpService` reads client addresses: the exact one for the
  refresh token records, and the key the limiter counts by.
- The numbers are the defaults; see
  [Configuration](../../CONFIGURATION.md) to change them.

## Logging and telemetry

The API logs each event once, as a `[LoggerMessage]` method of the area's
`<Area>Log` class, with named values. It never logs passwords, hashes, JWTs,
refresh tokens, Wahoo tokens, client secrets or connection strings; the only
secret in a log line is the one-time setup token, which is how the operator
receives it.

| Event | Level | Values | Logged by |
|---|---|---|---|
| Unexpected GraphQL resolver error (no domain code) | Error | exception, operation, path | `GraphQLErrorLogger` |
| Unexpected REST error | Error | exception | `UseExceptionHandler` |
| Wahoo request failed | Warning | action, user, failure kind | `WahooConnections`, `WahooSync` |
| Sign-in succeeded / signed out | Information | user (and token family) | `SessionEndpoints` |
| Sign-in failed | Warning | user and client address; for an unknown username only the address | `SessionEndpoints` |
| Refresh token reuse, token family revoked | Warning | user, token family | `TokenService` |
| Sign-in limit reached | Warning | limit kind, client address | `SignInLimiter` |
| Password changed, first Administrator created | Information | user | `UserMutation`, `FirstAdminCreator` |
| User created or deleted, password reset, role changed | Information | acting Administrator, target user (and roles) | `UserAdminMutation` |
| Startup checks, readiness failures | Warning / Error | migrations, exception | `DatabaseSchema`, `SetupState`, health endpoint |

Domain errors (validation, not found, ownership) are expected and not logged. A
password change, reset or role change revokes the user's sessions inside the
same event; a logout or a detected reuse is the token family event, so there is
no separate revocation line. Admin and password events are written after the
transaction commits.

Levels are set per category in `appsettings.json`: `Information` by default,
`Warning` for `Microsoft.AspNetCore`, `Microsoft.EntityFrameworkCore` (no SQL
command lines) and `HotChocolate`.

OpenTelemetry ([ADR-032](adr/ADR-032-opentelemetry-and-json-logs.md)) adds
traces and metrics for ASP.NET Core, Hot Chocolate, Npgsql and the Wahoo
`HttpClient`, exported over OTLP to the Aspire dashboard when the AppHost sets
`OTEL_EXPORTER_OTLP_ENDPOINT`. The container images write JSON console lines
(`Logging__Console__FormatterName=json`).

## Scalability

- Current capacity: One PostgreSQL instance; lists are paged with at most 200
  records per page.
- Scaling strategy: Use one PostgreSQL instance and one Docker Compose
  project for the initial self-hosted deployment; revisit scaling only when
  the product requires it.
- Known bottlenecks: Nested lists are loaded through projections without
  DataLoaders; the query cost limits are raised (default 10,000,000, `GraphQl:*`) for filtered pages.
  Only the calculated Garage fields use DataLoaders. They sum one user's
  activity rows in memory, which fits a personal history of a few thousand
  activities.

## Development guardrails

- Before code changes, inspect existing types, resolvers and data models.
- Do not manually store states already managed by EF Core or Hot Chocolate without justification.
- Do not duplicate domain rules in UI-specific resolvers.
- Handle errors explicitly and clearly for users; do not use silent fallbacks.
- Keep changes to the schema or data model synchronized with affected tests and documents.
- Use the smallest existing build or test command that covers the change.

## Technical detail sources

- [`../../concept/technology-stack.md`](../../concept/technology-stack.md)
- [`../../concept/architecture.md`](../../concept/architecture.md)
- [`../../concept/data-model.md`](../../concept/data-model.md)
- [`../../concept/api-design.md`](../../concept/api-design.md)
- [`../../concept/activity-management.md`](../../concept/activity-management.md)
- [`../../concept/security.md`](../../concept/security.md)
- [`../../concept/testing-deployment.md`](../../concept/testing-deployment.md)
- [`../frontend/SAD.md`](../frontend/SAD.md)

## ADR References

See [`../adr/README.md`](../adr/README.md) for backend and shared decision
records.
