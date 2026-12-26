# Athlify – Technology Stack

Technical detail documentation for the functional concept in [`CONCEPT.md`](CONCEPT.md).

## Overview

The application provides a German and English user interface. Project documentation is English-only, while source code, identifiers, API names and technical implementation terms are written in English.

| Layer | Technology | Status | Rationale |
|---|---|---|---|
| Frontend | React, TypeScript, Vite | In use | Component-based UI, static typing and fast development |
| UI components | Chakra UI v3 | In use | Accessible components, theming and light/dark mode ([ADR-002](../copilot/frontend/adr/ADR-002-chakra-ui-component-system.md)) |
| Localization | i18next / react-i18next | In use | German and English UI from translation resources ([ADR-003](../copilot/frontend/adr/ADR-003-i18next-localization.md)) |
| Backend | ASP.NET Core with C# (.NET 11) | Domain model implemented | Strongly typed web API and support for authentication and background tasks |
| API | GraphQL with Hot Chocolate | In use | One typed schema for all domain modules ([ADR-001](../copilot/adr/ADR-001-graphql-api-contract.md)) |
| Database | PostgreSQL | In use | Relational data model and suitable time-series aggregations; runs through Aspire in development and Docker Compose in self-hosted deployment with EF Core migrations ([ADR-011](../copilot/backend/adr/ADR-011-ef-core-migrations.md)); tests use EF Core InMemory or SQLite in memory and require no PostgreSQL server |
| Image processing | SkiaSharp 4.159.0 | In use for bicycle and gadget photos | Decodes, orients and resizes JPEG, PNG and WebP uploads server-side and encodes WebP with platform-specific Windows and Linux native assets; MIT licensed |
| External API | Wahoo Cloud API | Integrated, not yet verified against Wahoo | Source for cycling rides; replaces Strava ([ADR-021](../copilot/adr/ADR-021-wahoo-as-sync-provider.md)) |
| Authentication | JWT access tokens and rotating refresh tokens | In use; Wahoo OAuth2 connects a user’s account | User login and owner-scoped API access |
| End-to-end tests | Playwright with axe | In use for first-run setup and activity recording | A small suite of user journeys in a real browser against the Compose stack ([ADR-029](../copilot/adr/ADR-029-playwright-end-to-end-tests.md)) |
| Help site | Astro with Starlight, hosted on GitHub Pages | Skeleton in place, pages not written yet | A public user wiki, separate from the app and from `docs/` ([ADR-034](../copilot/adr/ADR-034-starlight-help-site-on-github-pages.md)) |

There is no backend analytics module; the frontend computes the Dashboard.

## Rationale

Separating the React frontend and ASP.NET Core web API supports a clear division between the user interface and domain processing. PostgreSQL represents personal data and its relationships. The Wahoo Cloud API is accessed through a dedicated integration layer so that external specifics do not determine the rest of the application.
