# Athlify – Testing Strategy and Deployment

Technical detail documentation for the functional concept in [`CONCEPT.md`](CONCEPT.md).

The following strategy describes the target product. The backend
has TUnit endpoint tests (`src/backend/Athlify.Api.Tests/`) against the
GraphQL endpoint. The frontend has Vitest + React Testing Library component
and routing tests (`npm test`), plus type checking and linting. There
are no git hooks. The repository includes a Docker Compose deployment
configuration for self-hosting.

## Testing strategy

| Test level | Focus |
|---|---|
| Unit tests | Individual services, analyses and UI components |
| Integration tests | Interaction of API, data access and Wahoo integration (against a scripted client) |
| API tests | Contract-compliant behavior of domain endpoints |
| End-to-end tests | Login, synchronization, activity management and dashboard |
| Manual tests | Usability, responsive presentation and visual consistency |

The most important user flows are login, synchronization, manual activity
entry, Garage, Body-Stats, Events and Dashboard. Tests must also cover
ownership isolation, idempotent synchronization, soft-delete non-reactivation,
explicit loading/empty/error states and bilingual central interfaces.
Garage coverage includes bicycle-photo ownership, validated upload boundaries,
replacement and removal, photo-only retry after a successful bicycle save,
and deletion of photos with their bicycle or account. Run the additive photo
migration against PostgreSQL; EF Core InMemory does not enforce its foreign
keys.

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
