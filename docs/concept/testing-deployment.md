# Athlify – Testing Strategy and Deployment

Technical detail documentation for the functional concept in [`CONCEPT.md`](CONCEPT.md).

The following strategy describes the target product. The backend
has TUnit endpoint tests (`src/backend/Athlify.Api.Tests/`) against the
GraphQL endpoint; the seed tool has its own tests
(`src/backend/Athlify.Seed.Tests/`). The frontend has Vitest + React Testing Library component
and routing tests (`npm test`), plus type checking and linting. There
are no git hooks. The repository includes a Docker Compose deployment
configuration for self-hosting.

## Testing strategy

| Test level | Focus |
|---|---|
| Unit tests | Individual services, analyses and UI components |
| Integration tests | Interaction of API, data access and Wahoo integration (against a scripted client) |
| API tests | Contract-compliant behavior of domain endpoints |
| End-to-end tests | First-run setup, sign-in and session, ownership between users, activity management, Garage photos, layout at phone width |
| Manual tests | Usability, responsive presentation and visual consistency |

End-to-end tests are a small Playwright suite in `src/e2e/` that drives the
built app against the Compose stack in a real browser
([ADR-029](../copilot/adr/ADR-029-playwright-end-to-end-tests.md)). Run it with
`scripts/test-e2e.sh`. So far it covers the first-run setup and recording an
activity: add it in the table, edit it, reload and open it in the calendar. The
other rows of the table above are planned. Both journeys also check the screens
they visit with axe in light and dark mode and fail on serious or critical
violations. That is not a WCAG conformance check: it covers only those screens,
and results that axe cannot decide do not fail.

The suite covers only what component and endpoint tests cannot: the
refresh-token cookie across reloads and tabs, the UI against the real backend,
two users at the same time, real layout and the deployed container.
Calculations, validation and component behavior stay in Vitest and TUnit. Wahoo
synchronization stays in backend tests against a local stand-in; at most the
connect and callback UI is tested end to end.

The most important user flows are login, synchronization, manual activity
entry, Garage, Body-Stats, Events and Dashboard. Tests must also cover
ownership isolation, idempotent synchronization, soft-delete non-reactivation,
explicit loading/empty/error states and bilingual central interfaces.
Garage coverage includes bicycle-photo ownership, validated upload boundaries,
replacement and removal, photo-only retry after a successful bicycle save,
and deletion of photos with their bicycle or account. SQLite tests use
`EnsureCreated` from the EF model; `MigrationsMatchModelTests` checks offline
that migrations cover the model. The regular test suite does not apply
migrations to a live PostgreSQL database. EF Core InMemory does not enforce
foreign keys; SQLite tests do.

### Coverage reports

Coverage describes code we write and maintain, so generated and declarative
code is excluded.

- Frontend: the `coverage` block in `src/frontend/athlify/vitest.config.ts`
  excludes Relay `__generated__` output, `.d.ts` files, `src/tests/**`,
  the three Chakra snippets `color-mode.tsx`, `toaster.tsx` and `tooltip.tsx` in
  `src/components/ui` and `src/main.tsx`. Only `.ts` and
  `.tsx` files are included, so locale JSON is not counted.
- Backend: `ExcludedFiles` and `ExcludedClasses` in
  `DotnetTestReportGenerate.cs` filter every generated source file (`*.g.cs`,
  which covers the Hot Chocolate `__Resolvers` classes and the `AddAthlifyTypes`
  registration, and `*.Designer.cs`), EF Core migrations and the model
  snapshot, the design-time `DbContext` factory, and the `HotChocolate` and
  `Microsoft` namespaces. Hand-written database code (`DbContext`,
  configurations) is reported.
- When a new generator is introduced, add its output to the matching list
  and check the report for the new entries.

## Deployment

Athlify is self-hosted. The frontend and backend run together in one
application container through Docker Compose, while PostgreSQL runs in a
separate internal container. The frontend is served as a static Vite build and
uses same-origin GraphQL requests through the application service. PostgreSQL
is persisted in a named volume and remains internal to the Compose network. A
reverse proxy provides external access and TLS termination. Regular backups
and a documented recovery process are required; the minimum supported
procedure is manual `pg_dump` and restore as described in
[`../CONFIGURATION.md`](../CONFIGURATION.md#docker-compose-deployment).
The PostgreSQL backup includes bicycle-photo bytes. The photo migration is
additive; rolling back application code must not drop the table or its stored
photos.
