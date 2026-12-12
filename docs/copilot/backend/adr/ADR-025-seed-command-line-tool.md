# ADR-025: Sample data comes from a separate command line tool that clears areas, not markers

**Date**: 2026-12-06
**Status**: Proposed
**Deciders**: Marco Ebneter (pending team review)

## Context

Sample data used to be inserted by `[Explicit]` TUnit tests in
`Athlify.Api.Tests/DatabaseSeeds/`. Those tests needed a gitignored settings file
with a connection string and a numeric owner id, could not be pointed at the
Docker Compose stack, hid destructive `Clears…` tests in the test suite, and were
documented in several places (issue 229). Automatic seeding with markers had been
removed before, because it wrote synthetic rows into running stacks. The decision
decides where the tool lives, how it targets a database and what "clear" means.

## Options Considered

### Option 1: Console project `Athlify.Seed` with commands `seed`, `clear` and `status`

- Pros: A tool is not a test; one documented entry point; the connection and the
  user are arguments; it ships nothing into the production image (the Dockerfile
  publishes only `Athlify.Api`); the logic is tested on SQLite.
- Cons: One more project in the solution and one more package (System.CommandLine).

### Option 2: Keep the explicit tests and document them better

- Pros: No new project.
- Cons: Destructive operations stay disguised as tests; the settings file and the
  owner id stay.

### Option 3: A command in `Athlify.Build`

- Pros: Existing console host.
- Cons: `Athlify.Build` is the CI and release pipeline, not a developer tool.

### Option 4: A seed service or an API endpoint in the application

- Pros: Works inside Compose.
- Cons: Puts a destructive path into the deployed application.

## Decision

**Chosen**: Option 1.

- The tool references `Athlify.Model`
  ([ADR-028](ADR-028-model-as-its-own-library.md)) and uses its
  `AthlifyDbContext`, so it follows the same model, filters and rules. The owner filter scopes every query to the
  target user (`--user`, by username).
- Each area is a seeder (`ISeeder`) with prerequisites; a registry sorts them.
  Areas are `tags`, `activities`, `merged-activities`, `body-stats`, `events`,
  `bikes`, `gadgets`, `maintenance-cycles` and `assignments`; the profile `tss`
  (`tss-scenario`, `tss-story`) is not part of `all`.
- Re-running skips an area in which the user already has rows. `--reset` clears the
  named areas first. `clear` removes every row of the named areas of the user,
  because sample rows carry no marker.
- Sample rows are reproducible: a base seed, a per-area sub-seed and a reference
  date replace the clock.
- It writes only to local hosts outside `Production` unless `--force` is given,
  prints the target without the password, and runs each area in one transaction.
- Presentation is separate from the operations. `ISeedOperations` prepares a
  plan (sanitized target, resolved areas, areas to clear) and runs it; destructive
  plans only run with explicit approval. The command handler and the interactive
  screen (Terminal.Gui) both call it, so target guard, owner scoping and per-area
  transactions are shared. The screen opens when the tool runs without a command
  (or with `tui`), because users should not have to know the commands to find out
  what the tool offers; every seeder carries a description that the screen shows.
  It offers no `--connection`, `--force` or `--yes`, and requires the typed phrase
  `CLEAR` or `RESET` before destructive operations.
- Connections can be saved under a name in an optional, untracked
  `appsettings.json`. The order is `--connection`, `--connection-name`, the
  environment variable, then the file's default. `Program` sets up the host and
  loads this file from the tool's own folder, then the environment variables.
- Compose publishes no database port; the optional `compose.seed.yaml` publishes it
  on the loopback interface for the tool.

## Consequences

- No required settings file, no `[Explicit]` tests, and `Bogus` moves out of the
  test project.
- `appsettings.json` holds passwords in plain text on the developer's machine;
  Git and Docker ignore it.
- `clear` can remove real data of the target user. The target is printed and a
  confirmation is required; `status` shows the counts beforehand.
- A new entity area needs one seeder class and one registration.
- The project takes a dependency on `Terminal.Gui` (2.6.0); it stays in the tool and
  is not published with the API image.
- The tool uses plain Npgsql without the retrying execution strategy of the Aspire
  enrichment, so it may open transactions itself.
- If sample rows ever need to be told apart from real ones, a marker column and a
  migration are required; this ADR would then be superseded.
