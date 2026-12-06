# Athlify – Architecture

Technical detail documentation for the functional concept in [`CONCEPT.md`](CONCEPT.md).

## Architecture overview

Athlify consists of a frontend, a web API and a database. The frontend communicates with the backend. The backend processes domain rules, stores personal data and integrates with Wahoo.

This is the target architecture. The current repository contains a
React/TypeScript frontend app shell and a GraphQL backend with the
owner-scoped domain model (Activities with merged activities, Garage, tags, Body-Stats and
Events), authenticated sessions, the responsive Garage overview and the Wahoo
account connection and synchronization (verified against the Wahoo API on 2026-12-06).
Dashboard analysis is still planned. The frontend calls the
backend for Body-Stats, Activities, Events, Settings, user management, the
Dashboard and Garage equipment.

```mermaid
flowchart LR
    FE[Frontend] --> API[Web API / GraphQL]
    API --> DB[(Database)]
    API --> WAHOO[Wahoo Cloud API]
```

## Domain modules

- Authentication and user administration, including the provisioned
  Administrator role
- Activities
- Wahoo synchronization
- Garage with bicycles and gadgets
- Body-Stats
- Events
- Dashboard and analyses

## Data flow

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database
    User->>FE: Log in
    FE->>BE: Domain requests
    BE->>BE: Check user and permissions
    BE->>DB: Read or change personal data
    DB-->>BE: Personal data
    BE-->>FE: Result
    Note over BE,DB: Dashboard analyses are built from activities, Body-Stats and events
```

Bicycle-photo bytes use an authenticated HTTP endpoint rather than GraphQL:
the frontend transfers them as binary data, and the backend stores them in the
same PostgreSQL database as the bicycle. Database backups therefore include
the photos.

## Folder structure

```text
athlify/
├── docs/concept/            # functional and technical concept
├── docs/copilot/            # implementation context, PRD/SAD, ADRs, learnings
├── src/backend/             # .NET solution: Athlify.Api and Athlify.Api.Tests
└── src/frontend/athlify/    # React/TypeScript/Vite app (standalone npm package)
```

The reverse proxy is still planned; the Wahoo synchronization boundary is implemented.
Introduce them deliberately rather than inferring them from the current tree.
