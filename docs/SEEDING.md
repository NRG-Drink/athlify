# Sample Data (Seeding)

Athlify never writes sample data when it starts. The command line tool
`src/backend/Athlify.Seed` inserts, removes and counts sample data on demand,
for one user at a time. It replaces the explicit `DatabaseSeed` tests that used
to live in `Athlify.Api.Tests`. The tool
reads the data model from `Athlify.Model` and does not reference the API.

Sample data is not the same as:

- the **Initial presets** that every new account receives
  ([ADR-019](copilot/adr/ADR-019-initial-presets-seeded-per-user.md)), and
- the **development users** that the API creates in the `Development`
  environment ([Configuration](CONFIGURATION.md)).

The design decision is recorded in
[ADR-025](copilot/backend/adr/ADR-025-seed-command-line-tool.md).

## Quick start

1. Start the stack so that the database exists and is migrated (for example
   `aspire run`). In the `Development` environment the user `user` already
   exists.
2. Save the connection once. Copy the example file and put in your connection
   string; Aspire generates the PostgreSQL password, so copy it from the Aspire
   dashboard (resource `postgres-db`):

   ```bash
   cp src/backend/Athlify.Seed/appsettings.example.json src/backend/Athlify.Seed/appsettings.json
   ```

3. Open the interactive tool:

   ```bash
   dotnet run --project src/backend/Athlify.Seed
   ```

   Or run single commands:

   ```bash
   dotnet run --project src/backend/Athlify.Seed -- status
   dotnet run --project src/backend/Athlify.Seed -- seed
   ```

Every run shows the target (host, port, database and user) and never the
password.

## Connections

`appsettings.json` in `src/backend/Athlify.Seed/` keeps named connections, so
you can switch between databases. Git and Docker ignore it, because it contains
passwords. The build copies it next to the tool and removes the copy again after
you delete the file.

```json
{
  "Seed": {
    "DefaultConnection": "aspire",
    "Connections": {
      "aspire": "Host=localhost;Port=5094;Database=postgres-db;Username=postgres;Password=<password>",
      "compose": "Host=localhost;Port=5432;Database=athlify;Username=athlify;Password=<password>"
    }
  }
}
```

The file is optional. The tool takes the first connection it finds:

1. `--connection "<connection string>"`
2. `--connection-name <name>`, an entry of `appsettings.json`
3. the environment variable `ConnectionStrings__postgres-db`
4. `DefaultConnection` of `appsettings.json`

A saved connection gets the same [safety checks](#safety) as any other.

Because the variable name contains a hyphen, Bash cannot `export` it, so set it
with `env` for one run:

```bash
env "ConnectionStrings__postgres-db=Host=localhost;..." dotnet run --project src/backend/Athlify.Seed -- status
```

PowerShell: `${env:ConnectionStrings__postgres-db} = "..."`.

## Interactive tool

Running the tool without a command, or with `tui`, opens a terminal screen:

```bash
dotnet run --project src/backend/Athlify.Seed -- [--user NAME] [--connection-name NAME]
```

The screen shows:

- a **Connection** drop-down with the saved connections, and `environment` when
  the variable is set (hidden when nothing is saved);
- the area list (`all`, `tss`, `help` and every area) with a description of the
  highlighted entry: what it inserts at the chosen size and which areas it needs;
- the seed options (size, seed, reference date, reset);
- the target (never the password) and the row count of every area for the user,
  a snapshot that is refreshed on demand and after each operation;
- the buttons **Seed**, **Clear**, **Refresh status** and **Quit**.

No area is ticked at the start; **Seed** and **Clear** act only on the areas you
tick. Navigate with Tab and Shift+Tab, move in the area list with the arrow keys,
tick areas with Space and quit with Esc or **Quit**. Space also opens the
connection drop-down; choose with the arrow keys and Enter. Controls are disabled
while an operation runs, and quitting is refused.

- It needs an interactive terminal. With redirected input or output it prints
  an error and exits with code 2 before starting. Use the commands below to
  script the tool.
- The screen has no `--connection`, `--force` or `--yes`; use the commands for a
  remote or `Production` target.
- **Clear** and **Seed** with *Reset* show a review of the target, the user and
  the areas first. The operator must type `CLEAR` or `RESET`; Cancel and Esc
  change nothing. The review states that real rows are removed as well.
- Each area still runs in its own transaction. If an operation fails or stops
  in the middle, the screen lists the completed areas and states that they are
  already committed; there is no whole-run rollback.
- Errors show a generic message; the connection string is never displayed.

## Commands

```text
seed  [areas...] [--size small|default|large] [--seed N] [--reference-date yyyy-MM-dd]
                 [--reset] [--yes] [--user NAME] [--connection-name NAME] [--connection CS] [--force]
clear <areas...|all>  [--yes] [--user NAME] [--connection-name NAME] [--connection CS] [--force]
status                [--user NAME] [--connection-name NAME] [--connection CS]
tui                   [--user NAME] [--connection-name NAME]    (also without a command)
```

| Option | Default | Meaning |
| --- | --- | --- |
| `areas` | `all` | One or more areas, a profile (`tss`, `help`) or `all`. Prerequisites of a seeded area are added |
| `--user` | `user` | Username whose rows are read and written. Every query is scoped to this user |
| `--connection` | see [Connections](#connections) | PostgreSQL connection string |
| `--connection-name` | `DefaultConnection` | Name of a connection in `appsettings.json` |
| `--size` | `default` | Amount of data, see below |
| `--seed` | `20261126` | Base of the random numbers |
| `--reference-date` | today (UTC) | The day that all dates count back from |
| `--reset` | off | Clear the named areas before seeding them |
| `--yes` | off | Skip the confirmation of `clear` and `--reset` |
| `--force` | off | Allow a host that is not local or `ASPNETCORE_ENVIRONMENT=Production` |

The same seed and reference date always produce the same rows, so a bug seen in
sample data can be reproduced.

## Areas

| Area | Content (default size) | Prerequisites |
| --- | --- | --- |
| `tags` | 8 tags used by the other areas | none |
| `activities` | 720 activities over 6 years | `tags` |
| `merged-activities` | 5 merged activities of 3 originals each over 2 years; the originals stay hidden | `tags` |
| `body-stats` | 400 measurements with gaps and evening values | none |
| `events` | 20 events over 6 years | none |
| `bikes` | 3 bicycles, the last one deactivated | `tags` |
| `gadgets` | 5 gadgets on one or two bicycles each | `tags`, `bikes` |
| `maintenance-cycles` | one cycle per bicycle and gadget | `bikes`, `gadgets` |
| `assignments` | a bicycle and a gadget on the 40 newest activities without a bicycle | `activities`, `bikes`, `gadgets` |
| `tss-scenario` (profile `tss`) | 11 days of activities with known TSS | none |
| `tss-story` (profile `tss`) | 182 days of training for the fitness charts | none |
| `help-*` (profile `help`) | The demo data of the help site, see [Help site data](#help-site-data) | other `help-*` areas |

Activities and events use the user's own activity and Event types of the initial
set (by key, then by name). A missing type is created once and reused; `clear`
never removes types, because they belong to the user's lists, not to the areas.

`--size small` inserts about a tenth of this, `--size large` about three
times as many activities and five times as many body measurements (2000).

The `tss` profile is not part of `all`. The data of the
[TSS manual test](copilot/frontend/TSS-MANUAL-TEST.md) is
`seed tss`; its activities carry the descriptions `TSS test scenario` and
`TSS training story`.

### Help site data

The profile `help` holds the rows behind every
[picture of the help site](../help/README.md#screenshots) and the numbers of its
examples: 18 months of rides that lead to a race, with names and descriptions that
read like real use without being anyone's. `pwsh scripts/screenshots.ps1` runs
`seed help` on a throwaway stack.

| Area | Content |
| --- | --- |
| `help-tags`, `help-bikes`, `help-gadgets` | tags, 3 bicycles (the last one deactivated) and 5 gadgets |
| `help-activities` | the rides of the season, each with a bicycle, its gadgets and a TSS |
| `help-events` | 9 events that explain the season, such as the race and a cold |
| `help-body-stats` | two measurements a week |
| `help-maintenance-cycles` | 5 distance intervals in different states |

- It is not part of `all`, shares no area with it, and is the same for every
  `--size`. The race is on the Sunday of the second week before the reference date.
- Its seeders are in `src/backend/Athlify.Seed/Seeders/Help/`. Change them only
  for the help site: other rows mean other pictures and other numbers on its pages,
  which `HelpProfileTests` checks. Development data belongs in the default areas.
- Use it for an empty account. The areas of both sets count and clear the same
  tables, so `seed help` skips an area in which the user has rows, and
  `clear help` removes all of them, like `clear all`.

## Re-running, resetting and clearing

- `seed` is idempotent per area: an area in which the user already has rows is
  skipped and reported as `skipped, n existing`. Nothing is duplicated.
- `seed <area> --reset` clears the named area (not its prerequisites) and seeds
  it again.
- `clear <areas>` removes **every** row of the named areas of that user, whether
  it came from the tool or not. There is no marker on sample rows. The command
  asks for confirmation unless `--yes` is given. `clear tags` removes all tags
  of the user, `clear activities` all activities including merged and deleted
  ones, and `clear tss` only the activities with the two TSS descriptions.
- Clearing `bikes` or `gadgets` also removes their links from the user's activities and events (the rows stay, the
  bike or gadget is emptied), so real rows lose that link as well.
- Areas are cleared dependents first and run in one transaction each.
- `status` prints the row count of every area for the user.

## Safety

- Writes are refused unless the host is `localhost`, `127.0.0.1`, `::1` or a
  `*.localhost` name, and `ASPNETCORE_ENVIRONMENT` is not `Production`. Pass
  `--force` only when you are sure about the target.
- The tool refuses a database with pending migrations (start the API once) and
  a user that does not exist, with a message that says what to do.
- Rows are only written for the user named by `--user`; other users are never
  read or changed.

## Docker Compose

The Compose stack does not publish PostgreSQL and starts without sample data and
without a user. To seed it:

1. Complete the [first-run setup](CONFIGURATION.md#first-start) to create a user.
   A new installation has no `user` account; pass the username you created with
   `--user`.
2. Publish PostgreSQL on the loopback interface with the override file:

   ```bash
   docker compose -f compose.yaml -f compose.seed.yaml up -d
   ```

   The port is `5432` unless `DB_PORT` is set in `.env`.
3. Run the tool against it, either with a saved connection
   (`--connection-name compose`, see [Connections](#connections)) or directly:

   ```bash
   dotnet run --project src/backend/Athlify.Seed -- seed \
     --user <username> \
     --connection "Host=localhost;Port=5432;Database=athlify;Username=athlify;Password=<POSTGRES_PASSWORD>"
   ```

4. Remove the published port again with `docker compose up -d`.

The override binds `127.0.0.1` only. Never publish the database port on a
reachable interface.

## Adding an area

1. Add a class that implements `ISeeder` in `src/backend/Athlify.Seed/Seeders/`:
   `Name`, `DependsOn`, `Profile` (`null` for the default set), `Describe` (the
   text the interactive tool shows) and `SeedAsync`, `ClearAsync` and
   `CountAsync` for the target user. Read the
   volumes from `SeedContext.Volumes`, the dates from `SeedContext.ReferenceDate`
   (never the clock) and the random numbers from `SeedContext.SubSeed(Name)`.
2. Register it in `Program.AddServices` with
   `services.AddSingleton<ISeeder, YourSeeder>()`.
3. Cover it in `Athlify.Seed.Tests/`; the tests run on SQLite and never
   need a real database.
