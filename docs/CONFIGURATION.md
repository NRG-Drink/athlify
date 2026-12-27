# Athlify Configuration

This reference lists the configuration that currently exists in the
repository. Never commit credentials or tokens.

## Backend (`src/backend/Athlify.Api/`)

| Setting | Location | Current value / behavior |
| --- | --- | --- |
| Local URL | `Properties/launchSettings.json` (`http` profile) | `http://localhost:5095`, GraphQL IDE at `/graphql` |
| Environment | `ASPNETCORE_ENVIRONMENT` in `launchSettings.json` | `Development` |
| Logging | `appsettings.json`; `Logging__Console__FormatterName` | `Information`; `Microsoft.AspNetCore`, `Microsoft.EntityFrameworkCore` and `HotChocolate` at `Warning`. The container images set `Logging__Console__FormatterName=json` (Dockerfile `ENV`, `ContainerEnvironmentVariable` in the API project), so they write one JSON object per line; set it to `simple` for plain lines. Events and levels: [backend SAD](copilot/backend/SAD.md#logging-and-telemetry) |
| Telemetry | `OTEL_EXPORTER_OTLP_ENDPOINT` (`Hosting/TelemetryExtensions.cs`) | Logs, traces and metrics go over OTLP only when this variable is set; the Aspire AppHost sets it for its dashboard. Unset in tests and Compose ([ADR-032](copilot/backend/adr/ADR-032-opentelemetry-and-json-logs.md)) |
| Database | `Database:AutoMigrate` (`Database/DatabaseServiceExtensions.cs`, `DatabaseOptions`) | PostgreSQL through `AddDbContext` + `EnrichNpgsqlDbContext` (connection `postgres-db`, provided by the Aspire AppHost); pending EF Core migrations from `Database/Migrations/` are applied at startup by default (`Database:AutoMigrate` is `true` in `appsettings.json`; set the environment variable `Database__AutoMigrate=false` to apply them yourself). With `false` and pending migrations the API logs them as an error and `/health/ready` answers `503` until they are applied. Back up the database before you start a new version: the first start changes the schema. Tests use EF Core InMemory or in-memory SQLite and need no PostgreSQL server |
| Development users | `Athlify:DevelopmentUser` and `Athlify:DevelopmentUser:RegularUser`, each with `FirstName`, `LastName`, `Username` and `Password` (`Domain/Users/DevelopmentUserProvisioner.cs`) | In the `Development` environment, startup creates the accounts if their username is missing: the Administrator (`admin` / `admin`) and a regular user (`user` / `user`). Requests still require authentication and use the signed-in user's owner context. Never run a reachable installation in `Development` |
| First-run setup | `GET /auth/setup/status`, `POST /auth/setup` (`Domain/Auth/SetupState.cs`) | No setting. While no Administrator exists, the API writes a one-time setup token to the log at `Warning` on every start. See [First start](#first-start) |
| Sign-in limit | `SignInLimit:MaxFailuresPerAccount`, `SignInLimit:MaxFailuresPerAddress` and `SignInLimit:WindowMinutes` (`Domain/Auth/SignInLimiter.cs`) | 5 failures of one account from one client address and 30 failures from one client address (failed sign-ins and wrong setup tokens) within 15 minutes; further attempts answer `429` with `Retry-After` until the window ends. There is no limit per account alone, and an IPv6 `/64` network counts as one address. Counts live in memory, so a restart lifts every block. All values must be greater than 0; environment variables such as `SignInLimit__MaxFailuresPerAccount` override them (Compose: see [Sign-in limit in Compose](#sign-in-limit-in-compose)). Behind a reverse proxy, see [Reverse proxy](#reverse-proxy). For how it works, see [Sign-in limit](copilot/backend/SAD.md#sign-in-limit) |
| Sample data | `src/backend/Athlify.Seed` | Never written at startup. The command line tool `Athlify.Seed` inserts, clears and counts sample data of one user on demand, including the data of the [TSS manual test](copilot/frontend/TSS-MANUAL-TEST.md). It can keep named connections in the untracked `src/backend/Athlify.Seed/appsettings.json`. See [Sample data](SEEDING.md) |
| Password policy | `PasswordPolicy:MinLength` and `PasswordPolicy:MaxLength` (`Domain/Auth/PasswordPolicy.cs`), in `appsettings.json` | 8 and 200 characters. The same rule applies to a password chosen in the settings and one set by an administrator. Environment variables `PasswordPolicy__MinLength` and `PasswordPolicy__MaxLength` override it; the frontend reads the limit from the API error, so it needs no setting |
| GraphQL limits | `GraphQl:*` (`Hosting/GraphQlOptions.cs`, read in `Hosting/GraphQLServiceExtensions.cs`) | Pages of at most 200 (default 100); query cost limits raised to 10,000,000; execution timeout 2 minutes. See [Operational settings](#operational-settings) |
| Wahoo | `Wahoo:EncryptionKey` | See [Wahoo](#wahoo) |

### Operational settings

Operational values that an operator may tune are bound from configuration, so each is set by an
environment variable (`Section__Key`) without a rebuild. An unset variable keeps the default, which
is the value that was hard-coded before, so existing installations behave as before. An invalid
value (not a number, out of range, or a default page size above the maximum) stops the application
at startup with a message that names the section. Comment a variable out instead of leaving it
empty: an empty number is rejected. Compose maps the variables of the second column and falls back
to the default when they are not set (see [`.env.example`](../.env.example)).

| Setting (environment variable) | `.env` variable | Default | Valid |
| --- | --- | --- | --- |
| `GraphQl:DefaultPageSize` | `GRAPHQL_DEFAULT_PAGE_SIZE` | `100` | 1 up to the maximum |
| `GraphQl:MaxPageSize` | `GRAPHQL_MAX_PAGE_SIZE` | `200` | at least the default page size |
| `GraphQl:MaxFieldCost`, `GraphQl:MaxTypeCost` | `GRAPHQL_MAX_FIELD_COST`, `GRAPHQL_MAX_TYPE_COST` | `10000000` | greater than 0 |
| `Auth:RefreshCookieName` | `REFRESH_COOKIE_NAME` | `refreshToken` | cookie token characters; empty means the default. The cookie path stays `/auth` because it must match the route group |
| `PasswordPolicy:MinLength`, `PasswordPolicy:MaxLength` | `PASSWORD_MIN_LENGTH`, `PASSWORD_MAX_LENGTH` | `8`, `200` | minimum at least 1 and not above the maximum |
| `Jwt:Issuer`, `Jwt:Audience` | `JWT_ISSUER`, `JWT_AUDIENCE` | `Athlify.Api`, `Athlify.Webclient` | non-empty; a change signs everyone out |
| `Jwt:LifetimeMinutes`, `Jwt:RefreshTokenLifetimeDays`, `Jwt:ClockSkewSeconds` | `JWT_LIFETIME_MINUTES`, `JWT_REFRESH_LIFETIME_DAYS`, `JWT_CLOCK_SKEW_SECONDS` | `15`, `7`, `30` | lifetimes greater than 0, clock skew 0 or more |
| `ConnectionStrings:postgres-db` | `ConnectionStrings__postgres-db` | none; also used by `dotnet ef` when set | PostgreSQL connection string |

The page sizes of the frontend must not exceed `GraphQl:MaxPageSize`, or the API rejects the query.
`Jwt:SigningKey`, `Database:AutoMigrate`, `SignInLimit:*`, `Wahoo:EncryptionKey` and
`POSTGRES_PASSWORD` are described above and in [Docker Compose deployment](#docker-compose-deployment).

Some values stay in code on purpose: domain limits shared with the database schema and the
frontend (field lengths, `HasMaxLength`), `UtcDateTime.FutureToleranceDays`, the decoded photo
limits, theme and UI timing such as `LONG_PRESS_MS`, and the `first: 200` of lookup queries, which
follow the default maximum page size.

Standard ASP.NET Core configuration precedence applies. Environment
variables override `appsettings.{Environment}.json`, which overrides
`appsettings.json`.

Most endpoint tests replace the current user with `TestCurrentUser`, which
reads the user id from `X-Test-User-Id` (`Athlify.Api.Tests/Infrastructure/MyWebApplicationFactory.cs`).
The default InMemory host also provisions the Development Administrator;
`SqliteWebApplicationFactory` disables that startup provisioning and creates
its own schema. Authentication tests use their own SQLite fixtures.

### Wahoo

Each user enters the client ID and secret of their own Wahoo application on the
Settings page ([ADR-022](copilot/adr/ADR-022-wahoo-integration.md)). The server
needs only the key that encrypts secrets and tokens.

| Setting | Environment variable | Behavior |
| --- | --- | --- |
| `Wahoo:EncryptionKey` | `Wahoo__EncryptionKey` (Compose: `WAHOO_ENCRYPTION_KEY`) | Base64 of 32 random bytes. Missing or invalid: the application starts and the Wahoo card in Settings tells how to add the key |

Create a key with PowerShell and put it in `.env` or a secret store, never in
the repository:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Keep the key: after a change, stored secrets and tokens are unreadable and users
have to connect again. The key in `appsettings.Development.json` is public and
only for development.

A user registers an application at
[developers.wahooligan.com](https://developers.wahooligan.com/cloud) and gives
Wahoo the redirect address: the application's own
address followed by `/settings`.

The AppHost serves the dev frontend over HTTPS at `https://localhost:7096`. On the first start it
trusts the ASP.NET dev certificate (`dotnet dev-certs https --trust`, which may show a confirmation
dialog) and exports it to `src/frontend/athlify/.certs/` as `dev.pem` and `dev.key` for Vite. The
folder is git-ignored and nothing needs to be set up by hand. If the export fails, the frontend
falls back to `http://localhost:5096`. Delete `.certs/` to export again, for example after
`dotnet dev-certs https --clean`.

### Local Production run

To try `Production` behavior locally, such as the [first start](#first-start),
run the AppHost with the API's `http-production` launch profile:

```powershell
aspire run -- --api-lp http-production
```

This environment has no usable signing key by default. Create `src/backend/Athlify.Api/appsettings.Production.json` first:

```json
{
  "Jwt": {
    "SigningKey": "<at least 32 random bytes>"
  }
}
```

Generate the key with PowerShell 7:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
```

The file is git-ignored and excluded from Docker images. Never commit it:
every `Production` host that has the file loads it. `dotnet publish` outside
Docker includes it.

The setup token is in the console log of the `cs-api` resource in the Aspire
dashboard. The database volume is shared with `Development` runs, so after one
of those an Administrator exists and the setup does not show. To start empty,
stop the AppHost, remove its PostgreSQL container if one is left and run
`docker volume rm athlify-postgres-data`. This deletes all local data.

### Database migrations

The schema is versioned with EF Core migrations
([ADR-011](copilot/backend/adr/ADR-011-ef-core-migrations.md)). From
`src/backend/`:

```bash
dotnet tool restore                      # installs the pinned dotnet-ef
dotnet ef migrations add <Name> --project Athlify.Model --output-dir Database/Migrations
```

A database created before the migrations existed (the prototype used
`EnsureCreated`) has no migration history and makes the API fail at startup
with "relation already exists". Delete the Aspire data volume once:
`docker volume rm athlify-postgres-data`. It held only prototype sample data.

## Frontend (`src/frontend/athlify/`)

| Setting | Location | Current value / behavior |
| --- | --- | --- |
| Dev server | `vite.config.ts` | Vite defaults (`http://localhost:5173`). The proxy targets the API endpoint that the AppHost injects, then `VITE_DEV_API_ORIGIN`, then `http://localhost:5095` |
| Build-time values | `src/lib/buildConfig.ts`, `Dockerfile` build arguments | `VITE_REQUEST_TIMEOUT_MS` (15000), `VITE_GRID_PAGE_SIZE` (100), `VITE_CHART_PAGE_SIZE` (200). A missing or invalid value falls back to the default with a console warning. The values are baked into the static build: they apply when you build the image yourself (`compose.yaml` passes `.env` as build arguments) and cannot be changed in the published image |
| UI language | `src/i18n/index.js` | Starts in `de`, fallback `en`. After sign-in and after a reload the language of the account applies (`src/auth/useAccountLanguage.ts`); it is chosen under Settings. Also sets `html lang` and the meta description (`meta.description`) |
| Help link | `src/lib/helpSite.ts` | The Help entry of the User Menu opens `https://nrg-drink.github.io/athlify/`. Set `VITE_HELP_SITE_URL` when building the frontend to use another address, for example after a move to a custom domain; the published image is built with the default |
| Crawler blocking | `public/robots.txt`, `index.html` | `Disallow: /` for every crawler and `noindex, nofollow, noarchive`; not configurable |
| Color mode | `src/components/ui/color-mode.tsx` | `next-themes`, class-based light/dark; follows the system until the user picks a mode, which is stored in `localStorage` (`theme`) |
| Theme | `src/theme/` | Colors, gradients, radii, text styles and self-hosted fonts ([ADR-005](copilot/frontend/adr/ADR-005-theme-tokens.md)) |
| TypeScript | `tsconfig.app.json`, `tsconfig.node.json` | Project references; unused locals/parameters are errors |
| Lint and format | `eslint.config.js`, `.prettierrc.json` | No semicolons, single quotes, width 100 |

Development uses the Vite proxy; production uses the relative `/graphql/`
endpoint through the combined ASP.NET application service, so no backend URL
is baked into the static build.

### Installable app

`npm run build` adds a web app manifest and a service worker (`sw.js`) to the
build. Browsers install the app and run the worker only over HTTPS or on
`localhost`. The development server has no service worker; use
`npm run build` and `npm run preview` to try it. The API sends `index.html`,
`sw.js` and `manifest.webmanifest` with `Cache-Control: no-cache`; a reverse
proxy in front must not replace that header.

A registered service worker stays on users' devices. To remove it, release
once with `selfDestroying: true` in the `VitePWA` options in
`vite.config.ts`: that worker unregisters itself and deletes the cached files.
Keep that release available until the devices have opened the app once.

## Repository tooling

| Setting | Location | Purpose |
| --- | --- | --- |
| npm package | `src/frontend/athlify/package.json` | Frontend dependencies, scripts and the Node.js version: use Node.js 24 LTS, as CI does (no root `package.json`) |
| .NET tools | `src/backend/dotnet-tools.json` | Pins `dotnet-ef` for creating migrations; restored automatically in the dev container |
| Dev container | `.devcontainer/devcontainer.json`, `post-create.sh` | Tools and editor plugins; forwarded API, HTTPS frontend (`7096`), HTTP fallback (`5096`), Aspire and pgweb ports; persistent volumes for GitHub/Copilot CLI logins, package caches and the frontend's `node_modules`. See [Dev container](#dev-container) |
| Database UI | `src/backend/Athlify.AppHost/AppHost.cs` | Aspire starts pgweb next to PostgreSQL on `http://localhost:5050` |
| Documentation root | `.agents/docs-root` | Points AI documentation skills to `docs/copilot` |

### Dev container

`.devcontainer/` provides .NET 11 SDK, Node.js, Docker-in-Docker, the Aspire
CLI, `dotnet-ef` and the `gh` and `copilot` CLIs. Aspire starts PostgreSQL
inside the container; the host only needs Docker to run the dev container. The
container forwards ports 5095 (API), 7096 (HTTPS frontend; 5096 is the HTTP
fallback), 15163 and 17244 (Aspire dashboard) and 5050 (pgweb). CLI logins,
the NuGet and npm caches and the frontend's `node_modules` live in Docker
volumes, so they survive rebuilds and never mix with a `node_modules` on the
host (`docker volume ls`, then `docker volume rm …` to reset).

Both editors get Copilot and i18n plugins. In WebStorm (JetBrains Gateway) the
container also installs the Markdown, Mermaid, GraphQL (with Relay support
through `graphql.config.yml`), Docker, `.env` and `.ignore` plugins. Mermaid
diagrams (for example the ERD in [`data-model.md`](concept/data-model.md)) do
not render in the Markdown preview of a dev container session; open the folder
in a local WebStorm or view the file on GitHub.

### Docker Compose deployment

Production-like self-hosting uses the root [`compose.yaml`](../compose.yaml)
with two services:

| Service | Role | Published by default |
| --- | --- | --- |
| `db` | PostgreSQL with the `postgres-data` named volume | No |
| `app` | ASP.NET Core GraphQL API, static Vite build, SPA fallback, startup migrations | `WEB_PORT` (default `8080`) |

For a server that should run the published image instead of building, use
[`help/public/docker-compose.yaml`](../help/public/docker-compose.yaml); see
[Install with Docker](https://nrg-drink.github.io/athlify/host/). Compose does
not pass other values of `.env` to the application: add a setting under
`environment` of the service `app`.

Start a clean stack with:

```bash
cp .env.example .env
# Set POSTGRES_PASSWORD and JWT_SIGNING_KEY in .env
docker compose up --build
```

Open the application at `http://localhost:8080` (`WEB_PORT`). The session
cookie is `Secure`, so any other address, including another device on the same
network, needs HTTPS in front of the application. Over plain HTTP, sign-in is
lost on reload.

The application applies pending EF Core migrations after PostgreSQL is
healthy. It serves the frontend assets, GraphQL and `/health/live` and
`/health/ready` from the same ASP.NET Core process. PostgreSQL is the only
internal service; the application is the only service published to the host.
The frontend keeps its relative `/graphql/` endpoint, so no API URL is baked
into the static build. The Compose app receives the database password through
the runtime environment and adds it to the connection string without baking it
into the image.

The Compose stack starts without any user and without sample data. Sample
data comes only from the seed tool; [Sample data](SEEDING.md#docker-compose)
explains how to reach the Compose database with `compose.seed.yaml`.

Every response of the app service carries `X-Robots-Tag: noindex, nofollow,
noarchive` and `/robots.txt` disallows all crawlers. There is no setting to
allow indexing. A reverse proxy in front must not remove or override the
header.

Compose requires `JWT_SIGNING_KEY` in `.env`: at least 32 random bytes that
sign access tokens. Generate one with `openssl rand -base64 48` (or
`[Convert]::ToBase64String((1..48 | % { Get-Random -Max 256 }))` in
PowerShell). With a short or default key the application stops at startup and the log
names the key problem.
Pending migrations are applied at startup in every environment, because
`Database:AutoMigrate` is `true` by default; back up the database before you
start a new version.

### Sign-in limit in Compose

Set these in `.env` to change the [sign-in limit](#backend-srcbackendathlifyapi),
then run `docker compose up -d` to recreate the `app` service. This also lifts
every current block.

| `.env` variable | Setting | Default |
| --- | --- | --- |
| `SIGN_IN_MAX_FAILURES_PER_ACCOUNT` | `SignInLimit:MaxFailuresPerAccount` | `5` |
| `SIGN_IN_MAX_FAILURES_PER_ADDRESS` | `SignInLimit:MaxFailuresPerAddress` | `30` |
| `SIGN_IN_WINDOW_MINUTES` | `SignInLimit:WindowMinutes` | `15` |

### Reverse proxy

The [sign-in limit](#backend-srcbackendathlifyapi) counts by client address.
Behind a proxy, the application sees the proxy's address unless
`TRUST_FORWARDED_HEADERS=true` is set in `.env`; Compose passes it on as
`ASPNETCORE_FORWARDEDHEADERS_ENABLED`, which makes the application take the
address from the last entry of `X-Forwarded-For`.

| Setup | `TRUST_FORWARDED_HEADERS` |
| --- | --- |
| Application reached directly | `false` (default). With `true`, a client can fake its address and pass the limit |
| Behind one proxy, application reachable only through it | `true`. With `false`, all clients share one address, and 30 wrong passwords from anyone block every sign-in |

Some Docker setups, such as Docker Desktop and rootless Docker, hide the
client address even without a proxy, so that all clients share one. The
warning that the application logs when a limit is reached shows the address it
counted.

A proxy on the same host reaches the application with
`WEB_PORT=127.0.0.1:8080`, which keeps the port closed to everyone else. Two
proxies in a row are not supported: the application would count the inner one.

After deploying, check that a client blocked on one network can still sign in
from another, and that sending an own `X-Forwarded-For` does not lift the
block.

### First start

A fresh database has no Administrator, so nobody can sign in yet. While that
is true, every start of the application writes a one-time setup token to the
log, at `Warning` level:

```bash
docker compose logs app | grep -i "setup token"
```

Open the application. The login page sends you to the setup page; enter the
token and the first Administrator's name, username and password, then sign in.
The password follows the password policy in the Backend table above.

- The token exists in memory only and changes with every start until setup is
  complete; use the one from the latest start.
- Setup works once. Afterwards the token stops working, the setup page is
  gone and `POST /auth/setup` answers `409`.
- The first start assumes one application process: the token belongs to the
  process that logged it.
- The Administrator state is cached in memory once it is true. If you remove
  every Administrator directly in the database, restart the application to
  open the setup again.
- The `Development` environment provisions its own users and never shows the
  setup.

For upgrades, take a PostgreSQL backup before replacing images. A minimal
manual backup and restore flow is:

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > athlify.sql
cat athlify.sql | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

Restore into a stopped or disposable stack when replacing an existing volume.
The database volume must not be removed during a normal upgrade. TLS
termination and the public DNS name belong to an external reverse proxy; the
application containers speak HTTP on the private Compose network. PostgreSQL's
`POSTGRES_*` initialization variables apply only when the volume is created;
changing `POSTGRES_PASSWORD` later requires rotating the database role
password before restarting the application.

The documentation root is resolved in this order, with the last one that is
set winning: default `docs/`, then `.agents/docs-root` (committed, relative
path), then `.agents/docs-root.local` (git-ignored, machine-specific), then
the `AI_DOCS_ROOT` environment variable. See the
[docs-root reference](../.agents/skills/project-docs/references/docs-root.md).
