# Athlify Backend – Code structure

How the backend code is laid out and what its file names mean. The rules
behind it (one type per file, comments, static classes, `=>` breaks) are in
[`AGENTS.md`](../../../AGENTS.md#code-conventions); formatting comes from
`src/backend/.editorconfig`.

## Projects

| Project | Holds |
|---|---|
| `Athlify.Model` | Entities, `AthlifyDbContext`, EF configurations and migrations ([ADR-028](adr/ADR-028-model-as-its-own-library.md)). No API types. |
| `Athlify.Api` | The GraphQL and REST API, startup and everything that runs per request. |
| `Athlify.Seed` | Command line tool for sample data. |
| `Athlify.AppHost` | Aspire host for local development. |
| `Athlify.Api.Tests`, `Athlify.Seed.Tests` | TUnit tests. |

## Folders in `Athlify.Api`

```text
Athlify.Api/
├── Program.cs        # only Add…/Use…/Map… calls
├── Database/         # database registration, DatabaseOptions, startup migration
├── Hosting/          # error handling, GraphQL server and its error logger, telemetry, frontend dev CORS, health endpoints, search engine blocking
└── Domain/
    ├── DomainServiceExtensions.cs   # calls every area's <X>ServiceExtensions
    ├── Common/       # used by most areas: errors, validation, user lists, extensions
    ├── Equipment/    # shared by bicycles and gadgets
    ├── Images/       # image upload and, from issue #345, the shared image pipeline
    └── <Area>/       # one folder per functional area, flat
```

`Common/` holds only what most areas use: `DomainGraphQLException` and its
error filter, `ValidationErrors`, `UserLists` and the `…Extensions` helpers.
Code shared by a few areas gets its own area named after what it is about:
`Equipment/` holds what bicycles and gadgets share (`EquipmentCrud`,
`EquipmentValidation`, totals, the GraphQL interface) and `Images/` the image
handling ([below](#images)). A type belongs to the area of the entity it
describes, even when another area uses it: `ActivityUsage` is in
`Activities/`, `BikeInput` in `Bikes/`. A feature with its own area keeps
all its code there, whoever the owner is: bike photos are in `Images/`, not
in `Bikes/`. Startup code belongs in `Hosting/`.

The namespace `Athlify.Api.Domain.Equipment` hides the `Equipment` entity
inside `Athlify.Api.Domain`, so code there writes it as
`Athlify.Model.Common.Equipment`. A `using` alias does not help, because
the enclosing namespace wins over it.

An area folder matches the folder of its entities in `Athlify.Model`
(`Domain/Activities/` ↔ `Athlify.Model/Activities/`). The namespace follows
the folder. Area names are plural (`Images/`, `Tags/`), so the namespace does
not clash with the entity inside it; `Equipment/` is the exception above.

## Images

Bicycle photos, gadget photos and later avatars are all images, so the code
for them lives in `Images/`, not in a `Photos/` area: an avatar is not a
photo. "Bicycle photo" and "Gadget photo" stay the user-facing terms.

All image code of the API is in `Images/`: `ImageUpload` and
`ImageUploadReader` (body reading, limits, type and pixel checks),
`BikePhotoEndpoints`, `GadgetPhotoEndpoints`, the two
`…PhotoPresenceDataLoader` classes, and `ImageServiceExtensions`, which
registers them and maps every image route in `MapImageEndpoints()`. The
owner areas only show the `hasPhoto` field in their `XObjectType`. The
`BikePhoto` and `GadgetPhoto` entities still sit with their owners in
`Athlify.Model` until issue #346 replaces them with `Image`.

Issue #345 (with #346 and #348) turns this into one pipeline. Its files go
into the same structure:

| File | Area | What it is |
|---|---|---|
| `Image` | `Athlify.Model/Images/` | Entity: one row per owner and size. Replaces `BikePhoto` and `GadgetPhoto`. |
| `ImageSize` | `Athlify.Model/Images/` | Enum `Thumb`, `Card`, `Full`. |
| `ImageOwner` | `Images/` | Key of the owner kind (bike, gadget, user) and its id, like `EquipmentKey`. |
| `ImageProcessor` | `Images/` | Decodes, applies the orientation, strips metadata, resizes and encodes WebP. |
| `IImageStore`, `DatabaseImageStore` | `Images/` | Reads and writes image rows; the interface allows a move to files later. |
| `ImageEndpoints` | `Images/` | The shared `GET`, `PUT` and `DELETE` handlers for any owner. |
| `ImagePresenceDataLoader` | `Images/` | Replaces the two presence data loaders. |

`MapImageEndpoints()` keeps mapping every image route, now to
`ImageEndpoints` with the owner kind: `/api/bikes/{uid}/photo`,
`/api/gadgets/{uid}/photo` and the avatar route. A new kind of image then
needs an owner kind and a route, not new classes. The per-owner
`…PhotoEndpoints` and `…PhotoPresenceDataLoader` classes are deleted.

## File name suffixes

`X` is the entity or concept, for example `Bike` or `ActivityType`. An area
has only the files it needs.

### GraphQL

| Suffix | Kind | What it is |
|---|---|---|
| `XQuery` | `[QueryType]` partial class | Root query fields, such as the paged `bikes` list. |
| `XMutation` | `[MutationType]` partial class | Root mutation fields. Delegates to `XCrud` or a service. |
| `XObjectType` | `[ObjectType<X>]` static partial class | How the API shows the entity: Relay node, hidden fields, computed fields. Static because Hot Chocolate requires it (HC0081). |
| `XNode` | class | Loads one entity by id for `node(id:)`. |
| `XInterfaceType` | interface type | A GraphQL interface shared by several entities (`EquipmentInterfaceType`). |
| `XDataLoader` | GreenDonut data loader | Batches a per-item lookup, such as counts or totals, to avoid N+1 queries. |

### Writing and rules

| Suffix | Kind | What it is |
|---|---|---|
| `XInput` | record | The only write model a client sends. Separate from the entity. |
| `XUpdateInput` | record | Input for an update that differs from create. |
| `XValidation` | class | Checks an `XInput` and throws one error with all problems. Holds the limits as constants. |
| `XRules` | class | Invariants that do not depend on the database. |
| `XCrud` | class | Create, update and delete of an entity, including its links. |

### Hosting and setup

| Suffix | Kind | What it is |
|---|---|---|
| `XServiceExtensions` | static extension class | DI registration of the area (`AddX`) and its endpoint mapping (`MapX…Endpoints`). |
| `XEndpoints` | class | Minimal API REST endpoints of one resource. See [REST endpoints](#rest-endpoints). |
| `XOptions` | class with `SectionName` | One configuration section, bound with `AddOptions<T>().BindConfiguration(T.SectionName)`. |
| `XOptionsValidator` | `IValidateOptions<T>` | Option rules that data annotations cannot express. |
| `XExtensions` | static extension class | Extension methods on a framework or model type. The only other static classes allowed. |
| `XLog` | static partial extension class | The area's `[LoggerMessage]` log lines (`logger.SignedIn(userId)`), one per event, with an event id from the area's range. See [Logging](#logging). |

### Data shapes

| Suffix | Kind | What it is |
|---|---|---|
| `XResponse` | record | Body of a REST response. |
| `XResult`, `XOutcome` | record | What a service or mutation did. |
| `XUsage` | record | Counted or summed values that are not an entity (`TagUsage`, `ActivityUsage`). |
| `XKey` | record | Composite data loader key. |
| `XPage`, `XCursor`, `XPaging` | record/class | Hand-written paging where the standard connection does not fit. |
| no suffix | enum or record | A domain value such as `MaintenanceStatus` or `EquipmentKind`. |

### Services without a fixed suffix

A class that does one job is named after that job: `MaintenanceDueCalculator`,
`WahooImportPlanner`, `UserDataDeletion`, `NewUserSetup`. `InitialX` holds
the data every new user starts with.

### Interfaces

A service is a `sealed` class injected as itself. It gets an interface only
for one of these reasons:

| Reason | Example |
|---|---|
| It is the boundary to an external system or to I/O | `IWahooApi` (`HttpWahooApi`, tests: `ScriptedWahooApi`), `IInteractiveTerminal`, the planned `IImageStore` |
| It has several implementations at runtime | `ICurrentUser`, `ISeeder` |
| A test must replace it and has no other way in | `IHashService`, wrapped by the password change race test |
| It is a contract between projects | `ICurrentUser` (in `Athlify.Model`, implemented in `Athlify.Api`) |

Tests run the real services through the API, so a single implementation that
nothing replaces needs no interface; time goes through `TimeProvider`. The
interface sits next to its implementation and starts with `I`.

Plain services that read data are also named `…Query`
(`EquipmentUsageQuery`, `MaintenanceProgressQuery`). They are not GraphQL
root types: only classes with `[QueryType]` are.

## REST endpoints

Everything outside GraphQL is a minimal API endpoint:

| Class | Routes |
|---|---|
| `Auth/SessionEndpoints` | `POST /auth/login`, `/auth/refresh`, `/auth/logout` |
| `Auth/SetupEndpoints` | `GET /auth/setup/status`, `POST /auth/setup` |
| `Images/BikePhotoEndpoints`, `Images/GadgetPhotoEndpoints` | `GET`, `PUT`, `DELETE /api/{bikes,gadgets}/{uid}/photo`; become `Images/ImageEndpoints` with issue #345 |
| `Hosting/HealthEndpointExtensions` | `GET /health/live`, `/health/ready` |

- One class per resource, named `<Resource>Endpoints` (suffix, like every
  other kind), in the area of that resource.
- Handlers on a resource are named after the HTTP verb: `GetAsync`,
  `PutAsync`, `DeleteAsync`. Handlers for an action are named after the
  action: `LoginAsync`, `GetStatusAsync`, `SetupAsync`. Every handler ends in
  `Async`; there is no `Handle` prefix.
- Handlers take their services as parameters, and every parameter names its
  source: `[FromRoute]` for route values, `[FromQuery]` for the query string,
  `[FromBody]` for the input record and `[FromServices]` for services, all
  from `Microsoft.AspNetCore.Mvc`. `HttpContext`, `HttpRequest` and
  `CancellationToken` have no attribute; the framework binds them by type.
  Never use Hot Chocolate's `[Service]` here: minimal APIs ignore it.
- GraphQL resolvers (`XQuery`, `XMutation`, `XObjectType`) use no binding
  attributes; Hot Chocolate injects registered services by type.
- The class is a singleton registered in `<Area>ServiceExtensions`, which also
  maps its routes in a `Map…Endpoints()` method (`MapAuthEndpoints`,
  `MapImageEndpoints`).
- Routes without logic (health) stay lambdas in a static `…Extensions` class
  in `Hosting/`.
- Every handler takes a `CancellationToken` and passes it to the database.
- Handlers return results for expected outcomes (`Results.Unauthorized()`,
  `Results.NotFound()`) and services return `null` or a result record for
  them, not an exception. Handlers do not catch unexpected exceptions: the
  exception handler in `Hosting/ErrorHandlingExtensions` logs them and
  answers `500` with a problem details body without internal details. Catch
  only to undo something and rethrow, as the login does for its sign-in
  attempt.

## Logging

- A class that logs takes `ILogger<Self>` and calls the methods of its area's
  `<Area>Log` class; no `logger.LogX("…")` calls with inline templates.
- Event ids are grouped per area: Auth 1000s, Users 2000s, Wahoo 3000s,
  GraphQL (`Hosting/GraphQLLog`) 4000s, Database 5000s.
- Log where the outcome is decided, once: Wahoo failures at the catch that
  turns them into the user's error code, admin events after the commit.
- Levels belong in `appsettings.json` per category, not in code. Telemetry is
  set up in `Hosting/TelemetryExtensions.cs`.

## Folders inside an area

Area folders stay flat. Files are not grouped by kind (no `Inputs/`,
`Records/` or `Resolvers/` folders):

- The suffix already groups them: sorted by name, all `Activity…` files sit
  together and the suffix tells what each one is.
- A kind folder splits one feature over several folders, which is what the
  area folders exist to avoid.
- The namespace follows the folder, so kind folders would add namespaces and
  `using` lines without separating anything.

When an area grows past about 20 files, split it by sub-feature, not by kind,
for example `Wahoo/Import/` and `Wahoo/Connection/`. Each sub-folder then
holds its own queries, inputs and records. `Wahoo/` (37 files) and `Auth/`
(32 files) are past that size and not split yet.

## Test folders

`Athlify.Api.Tests` mirrors the areas: the tests of `Domain/Bikes/` live in
`Bikes/`, those of `Hosting/` in `Hosting/`, and the namespace follows the
folder (`Athlify.Api.Tests.Bikes`).

- Shared test hosts and GraphQL helpers (`MyWebApplicationFactory`,
  `SqliteWebApplicationFactory`, `GraphQl`, `DomainGraphQl`, …) live in
  `Infrastructure/`. The project imports that namespace globally, so tests
  need no `using` for it.
- A helper that one area uses stays in that area (`SavedViewGraphQl`,
  `WahooWebApplicationFactory`).
- Tests that span several areas (`OwnershipTests`, `DomainOwnershipTests`,
  `NodeLookupTests`, `ArchitectureTests`, `ConventionTests`) stay at the
  project root.
- `Auth/` has one sub-folder per test host (`Expired/`, `Limiter/`, …),
  because each one starts the API with its own `appsettings.json`.

## Test categories

Every test class carries a resource tag (`#Unit`, `#Internal`, `#External`)
and an area category. What they mean, how to pick them and how to run a subset
is in [`TESTING.md`](TESTING.md#two-categories-per-test-class).

## Checked conventions

`ConventionTests` checks the rules of this document and of `AGENTS.md` on
the compiled `Athlify.Api` and `Athlify.Model` types and on the source files
of every backend project:

- concrete classes are sealed unless a class derives from them;
- static classes hold only extension methods or Hot Chocolate types;
- awaitable methods end in `Async`, except GraphQL resolvers;
- each file holds one top-level type named like the file;
- the file-scoped namespace follows the folder;
- each test class has one resource and one area category, the area matching
  its folder ([`TESTING.md`](TESTING.md#the-check)).

EF Core migrations are generated and are not checked.
