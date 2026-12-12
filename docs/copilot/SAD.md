# Athlify — Software Architecture Document

**Project**: Athlify  
**Last Updated**: 2026-10-21
**Version**: 1.0

## Overview

Athlify is planned as a web application with a bilingual frontend, a backend
API, persistent personal data and a Wahoo integration. The current repository
contains an ASP.NET Core, Hot Chocolate GraphQL and PostgreSQL (EF Core, Npgsql)
backend (`src/backend/`) with the owner-scoped domain model, and a
React/TypeScript frontend (`src/frontend/athlify/`); the Body-Stats page and
the Activities list with add, edit, duplicate and delete already call the
API. Authentication,
Users can connect Wahoo and import their rides; this is not yet verified
against Wahoo. The Dashboard computes its analyses in the frontend. Planned
architecture must not be presented as implemented behavior.

This document is the canonical architecture entry point for the configured
documentation root.

## Architecture Style

The target is a modular application with separated frontend views, backend
domain areas, persistence and integration boundaries. The backend domain
areas and authentication exist; there is no backend analytics module.

## System Components

```mermaid
flowchart LR
    FE[Frontend] --> API[Backend API / GraphQL]
    API --> DOMAIN[Domain modules]
    DOMAIN --> DB[(Persistence)]
    DOMAIN --> WAHOO[Wahoo Cloud API]
```

## Technology Stack

| Layer | Technology | Status |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite | App shell |
| UI components | Chakra UI v3 ([ADR-002](frontend/adr/ADR-002-chakra-ui-component-system.md)) | Proposed |
| Localization | i18next ([ADR-003](frontend/adr/ADR-003-i18next-localization.md)) | Proposed |
| API contract | GraphQL via Hot Chocolate ([ADR-001](adr/ADR-001-graphql-api-contract.md)) | Proposed; implemented for the domain areas |
| Validation errors | Field, stable rule id and limit extensions, translated by the client ([ADR-015](adr/ADR-015-validation-error-contract.md)) | Proposed; users and Garage inputs |
| Backend | ASP.NET Core (.NET 10) | Domain model implemented |
| Database | PostgreSQL through Docker Compose in production and Aspire in development, EF Core migrations ([ADR-011](backend/adr/ADR-011-ef-core-migrations.md)) | In use |
| Ownership | EF Core query filters behind `ICurrentUser` ([ADR-009](adr/ADR-009-ownership-query-filters.md)) | Proposed; implemented with a development user |
| Test persistence | EF Core InMemory and SQLite in-memory | Endpoint tests use InMemory or SQLite according to the behavior under test; no PostgreSQL server is required |
| Tests | TUnit (backend); Vitest and React Testing Library (frontend) | In use |
| Authentication | Backend-owned authentication and authorization | Planned |
| External integration | Wahoo Cloud API through backend synchronization | Connection and synchronization implemented, not yet verified against Wahoo |

See the [technology stack](../concept/technology-stack.md) and the
[backend SAD](backend/SAD.md) for detail.

## Key Components

### Frontend

Presents navigation, forms, views, filters, charts, local UI states and
accessible feedback. It does not own persistence, authorization or domain
calculations.

### Backend API

Exposes the frontend contract, validates requests, enforces authentication
and ownership, and delegates to domain modules and persistence.

### Domain Modules

The planned modules cover authentication and user assignment, Administrator
user management, Activities and Wahoo synchronization, Dashboard analysis,
Garage, Body-Stats and Events. Administrators retain the complete personal
user experience.

### Persistence and Integration Boundaries

Persistence owns durable personal records and synchronization state. Wahoo
is an external source whose identifiers, duplicate handling and
deletion behavior must be reconciled by the backend.

## Data Flow

Authenticated frontend requests enter through the backend API, are checked
against the logged-in owner context, and are handled by the relevant domain
module and persistence boundary. Wahoo data enters through synchronization
before it is exposed to the frontend.

## External Integrations

| Service | Purpose | Authentication |
| ------- | ------- | -------------- |
| Wahoo | Import cycling rides through backend synchronization | Backend-managed OAuth/token flow |

## Security Model

- Authentication is required for personal areas.
- Administrators have all regular-user permissions in addition to
  Administrator-only user management.
- Every server-side query and mutation enforces the owner context.
- Frontend filters never replace backend authorization.
- Credentials and tokens do not belong in source code, documentation,
  fixtures or logs.

See the [security concept](../concept/security.md) and
[backend SAD](backend/SAD.md).

## Scalability

- Current capacity: backend on a single PostgreSQL instance, with sample
  data only after the seed tool ran (`docs/SEEDING.md`); the Body-Stats page calls it.
- Scaling strategy: self-hosted for individual users. The initial deployment
  uses one PostgreSQL instance and one Docker Compose project
  ([testing and deployment](../concept/testing-deployment.md)).
- Known bottlenecks: Wahoo API rate limits; nested lists are loaded without
  DataLoaders.

## Detailed Architecture

- [Architecture overview](../concept/architecture.md)
- [Data model](../concept/data-model.md)
- [API design](../concept/api-design.md)
- [Activity management and synchronization](../concept/activity-management.md)
- [Frontend architecture](frontend/SAD.md)
- [Backend architecture](backend/SAD.md)

## ADR References

Cross-cutting decisions are indexed in
[`adr/README.md`](adr/README.md), currently
[ADR-001: GraphQL as the frontend/backend API contract](adr/ADR-001-graphql-api-contract.md). Frontend- and backend-specific decisions
are indexed from the respective Copilot documentation.
