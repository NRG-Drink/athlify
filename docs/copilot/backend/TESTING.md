# Athlify Backend – Testing

How the backend tests are organized, tagged and run. The testing strategy for
the whole product is in
[`../../concept/testing-deployment.md`](../../concept/testing-deployment.md);
folder names are in [`CODE-STRUCTURE.md`](CODE-STRUCTURE.md#test-folders).

## Test projects

| Project | Tests |
|---|---|
| `src/backend/Athlify.Api.Tests` | The API: GraphQL and REST endpoints through an in-process test host, services, conventions |
| `src/backend/Athlify.Seed.Tests` | The seed command line tool |

Both are TUnit projects and run as executables:

```powershell
dotnet run --project src/backend/Athlify.Api.Tests
```

Tests use EF Core InMemory or in-memory SQLite, never a real PostgreSQL
([ADR-011](adr/ADR-011-ef-core-migrations.md)).

## Two categories per test class

Every test class carries exactly two TUnit categories:

1. a **resource tag** that says what the test needs to run;
2. an **area** that says which part of the backend it tests.

The resource tags start with `#` so they read as tags next to the area.

```csharp
[Category("#Unit")]
[Category("Wahoo")]
public sealed class WahooLogTests
{
    [Test]
    public async Task AFailedConnectionIsLogged() { … }
}
```

Put the two attributes on the class, directly above its declaration, resource
first. Do not put categories on single test methods.

### Resource tags

| Tag | Meaning | Examples here |
|---|---|---|
| `#Unit` | Everything stays inside the test process. The in-process test host (`MyWebApplicationFactory`, `AuthApiFactory`), EF Core InMemory and SQLite with `Mode=Memory` all count as in memory. Runs anywhere, in any order, in parallel. | Almost every test: GraphQL and REST tests, auth tests, Wahoo tests against `ScriptedWahooApi`, `HashServiceTests` |
| `#Internal` | Uses machine resources itself: reads or writes files or folders, opens a network port or connection, starts a local process. Runs on any developer machine and in CI, but depends on the file system or network stack. | `ConventionTests` (reads the source files), `SearchEngineBlockingTests` (temporary web root), `SeedRuntimeConfigurationTests` (temporary directory), `TargetDatabaseTests` (connects to `127.0.0.1:1`) |
| `#External` | Needs something outside the machine or a running service: a Docker container, a real PostgreSQL, the real Wahoo API, any website. | None yet |

Pick the tag by asking, in this order:

1. Does the test need a container, a database server or anything on the
   internet? Use `#External`.
2. Does the test itself touch the file system, the network or another process?
   Use `#Internal`.
3. Otherwise use `#Unit`.

Only what the test itself does counts. A test host reads `appsettings.json`
from disk at startup; that does not make a test `#Internal`. String values that
look like addresses (`http://localhost:5096/settings` as a redirect URI) do not
count either.

### Areas

| Area | Test folders and root classes |
|---|---|
| `Auth` | `Auth/`, `Users/`, `OwnershipTests`, `DomainOwnershipTests`, `NodeLookupTests` |
| `Wahoo` | `Wahoo/` |
| `Platform` | `Hosting/`, `Database/`, `Infrastructure/`, `ConventionTests`, `ArchitectureTests` |
| `Seed` | everything in `Athlify.Seed.Tests` |
| `Domain` | every other folder of `Athlify.Api.Tests` (`Activities/`, `Bikes/`, `Tags/`, …) |

The area follows the folder. A test in a new ordinary area folder uses
`Domain` without further changes. A new special folder, or a new test class at
the project root, needs an entry in `ConventionTests.SpecialAreas`.

### The check

`ConventionTests.EachTestClassHasOneResourceAndOneAreaCategory` reads the
source files of both test projects. It fails when a file with `[Test]` methods
does not have exactly one resource tag and the area of its folder, for example:

```text
Athlify.Api.Tests/Wahoo/WahooLogTests.cs: [#Unit, Domain], area Wahoo
```

## Running a subset

TUnit filters on categories with `--treenode-filter` after `--`:

```powershell
dotnet run --project src/backend/Athlify.Api.Tests -- --treenode-filter "/*/*/*/*[Category=#Unit]"
```

| Filter | Runs |
|---|---|
| `[Category=#Unit]` | Only the in-memory tests |
| `[Category!=#External]` | Everything CI runs |
| `[Category=Wahoo]` | One area |
| `[Category=#External]` | Only the tests that need containers or outside services |

To run one class or one test instead, filter by name:
`--treenode-filter "/*/*/WahooLogTests/*"`.

## CI

The test workflow (`.github/workflows/ci-cd.test.yml`) runs both projects with
`--treenode-filter "/*/*/*/*[Category!=#External]"`, so `#External` tests never
run in CI. Run them by hand on a machine that has what they need.

## Adding an `#External` test

Keep these rare: almost everything can be tested in memory with a test host
and a stand-in such as `ScriptedWahooApi`. When a test really needs an outside
resource:

- tag it `#External`, so CI skips it and `#Unit` runs stay self-contained;
- read the connection or address from configuration or an environment
  variable, never from a value committed in the repository;
- say in the class summary what has to run before the test (for example a
  PostgreSQL container on port 5094);
- leave no data behind that another run could trip over.
