# Athlify

![.NET 11](https://img.shields.io/badge/.NET-11-512BD4?logo=dotnet&logoColor=white)
![GraphQL](https://img.shields.io/badge/GraphQL-Hot%20Chocolate-E10098?logo=graphql&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

## Table of Contents

- [Athlify](#athlify)
  - [Table of Contents](#table-of-contents)
  - [Overview \& Features](#overview--features)
    - [Modules](#modules)
    - [Notable achievements](#notable-achievements)
  - [Tech Stack \& Sources](#tech-stack--sources)
  - [Documentation](#documentation)
  - [Help site](#help-site)
  - [Getting Started \& Installation](#getting-started--installation)
    - [Try it with Docker](#try-it-with-docker)
    - [Develop locally](#develop-locally)
    - [Dev Container](#dev-container)
  - [Usage](#usage)
  - [Contributing](#contributing)
  - [Issues](#issues)
  - [License](#license)

## Overview & Features

Athlify is a self-hosted web application for cyclists. It keeps rides,
equipment, maintenance, body measurements and events in one place and shows how
they develop over time, without any social features. It is a student project;
the functional scope is described in the
[software concept](docs/concept/CONCEPT.md).

![Dashboard comparing the distance per month of two years, on a desktop screen](docs/images/dashboard-desktop.png)

<img src="docs/images/dashboard-phone.png" width="300" alt="Dashboard with the weekly distance on a phone screen">

### Modules

| Module | What it does |
| --- | --- |
| User management | First-run setup of the Administrator, user administration, profile, language and password |
| Security | Sign-in with roles; the server limits every record to its owner |
| Activities | Table with filters and saved views, calendar, add, edit, delete and merge; ride import from Wahoo |
| Garage | Bicycles with photo, gadgets, maintenance cycles with due status |
| Dashboard | Configurable charts and a table of metrics per period, comparison of two periods, events shown in the charts |

Events (linkable to bicycles and gadgets), Body-Stats and your own tags and
activity types complete the modules.

### Notable achievements

- German and English interface, light and dark mode, layouts for desktop and
  phone.
- Own GraphQL API with cursor pagination and server-side filtering and sorting.
- Wahoo import that shows likely duplicates before it writes anything.
- One Docker Compose stack for the frontend, the API and the database.
- Automated frontend and backend tests, run by GitHub Actions.
- End-to-end tests of the first-run setup and of recording an activity in a real
  browser, with automated accessibility checks on those screens.
- A [sample-data tool](docs/SEEDING.md) for years of test data.

**Why Wahoo instead of Strava:** the project first planned a Strava
synchronization, but the Strava API now requires a paid subscription
([ADR-021](docs/copilot/adr/ADR-021-wahoo-as-sync-provider.md)). The Wahoo
import is tested against a local stand-in and has **not been verified against
Wahoo itself**.

## Tech Stack & Sources

| Area     | Technology                                                                                  |
| -------- | ------------------------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript, Vite, Relay, Chakra UI v3 (custom theme), AG Grid, react-router-dom, i18next, Recharts, self-hosted Inter and Barlow Semi Condensed |
| Backend  | .NET 11, ASP.NET Core, Hot Chocolate GraphQL 16, EF Core + PostgreSQL (Aspire)              |
| Testing  | TUnit (backend); Vitest + React Testing Library, ESLint, Prettier and `tsc` (frontend); Playwright + axe (end to end) |

```text
src/
├── backend/              # Athlify.slnx: API, tests, Aspire AppHost and seed tool
└── frontend/athlify/     # React/Vite app (standalone npm package)
```

The reasons for each choice are described in the
[technology stack](docs/concept/technology-stack.md). Architecture decisions
are recorded as ADRs (see [Documentation](#documentation)).

## Documentation

- [Documentation hub](docs/README.md): product, requirements and technical
  documents.
- [AI documentation index](docs/copilot/README.md): source authority,
  frontend/backend context, ADRs and learnings for AI-assisted work.
- [Glossary](docs/GLOSSARY.md): shared domain and UI terminology.
- [Personas](docs/copilot/personas.md): who the UI is designed for.
- [Backend code structure](docs/copilot/backend/CODE-STRUCTURE.md): folder
  layout and file name suffixes of the backend.
- [Backend testing](docs/copilot/backend/TESTING.md): test categories
  (`#Unit`, `#Internal`, `#External` and areas) and how to run a subset.
- [Configuration](docs/CONFIGURATION.md): ports, settings and tooling
  configuration.
- [Sample data](docs/SEEDING.md): insert, clear and count sample data with the
  seed tool.
- [Contributing guide](docs/CONTRIBUTING.md): branches, commits, hooks and
  documentation rules.
- [Installable app (PWA)](docs/PWA.md): what it does and does not do, how it
  works, hosting and tests.
- [PWA evaluation](docs/PWA-EVALUATION.md): whether and how Athlify becomes an
  installable web app.
- [Extra effort](docs/EXTRA-EFFORT.md): work beyond the course requirements
  (draft).
- School documents: [assignment](docs/administration/Projekt_2.pdf),
  [project proposal](docs/administration/mail_submit-project.md) and
  [early UI mockup](docs/administration/AthlifyV2.html).

## Help site

[`help/`](help/README.md) holds the public user wiki, published to
<https://nrg-drink.github.io/athlify/>. It explains how to use the app and how to
[run your own server](https://nrg-drink.github.io/athlify/host/) from the official
image; the documents in `docs/` are for people who build Athlify. The wiki's
structure and writing rules are in the
[help wiki playbook](docs/help-wiki/PLAYBOOK.md) and its
[style guide](docs/help-wiki/STYLE-GUIDE.md).

## Getting Started & Installation

```bash
git clone https://github.com/NRG-Drink/athlify.git
cd athlify
```

### Try it with Docker

Needs only Docker with Compose.

1. Create the configuration file:

   ```bash
   cp .env.example .env
   ```

2. In `.env`, set `POSTGRES_PASSWORD` to a password of your choice and
   `JWT_SIGNING_KEY` to a random text of at least 32 characters (for example
   from `openssl rand -base64 48`). Set `WEB_PORT` if port 8080 is taken.
3. Build and start the application. The first build takes several minutes.

   ```bash
   docker compose up --build -d --wait
   ```

4. Read the one-time setup token from the line that mentions `setup token`. Use
   the latest one: it changes with every start until the setup is done.

   ```bash
   docker compose logs app
   ```

5. Open `http://localhost:8080`, enter the token, create the Administrator and
   sign in. A new installation contains no data.

Use `http://localhost`. Any other address, including a phone on the same
network, needs HTTPS in front of the application, or the sign-in is lost on
reload. The steps were tested with a Chromium-based browser. Stop with
`docker compose down`; the data stays in a Docker volume.
The help pages on [running your own server](https://nrg-drink.github.io/athlify/host/)
cover the published image with HTTPS;
[Configuration](docs/CONFIGURATION.md#docker-compose-deployment) covers
upgrades, backups and the optional Wahoo key.

### Develop locally

Needs the .NET 11 SDK, Node.js 24 LTS with npm, Docker and the
[Aspire CLI](https://aspire.dev/get-started/install-cli/).

```bash
cd src/frontend/athlify
npm install
npm run relay      # generates the git-ignored Relay files
cd ../../..
aspire run
```

The application opens at `https://localhost:7096` (`http://localhost:5096`
without a development certificate). The first start may ask to trust the
certificate; on Linux the browser can still warn about it, which is safe to
accept for `localhost`. Sign in with one of the development accounts:

| Username | Password | Role |
| --- | --- | --- |
| `user` | `user` | User |
| `admin` | `admin` | Administrator |

If the API fails at startup with "relation already exists", your database
volume was created before the migrations existed; remove it once with
`docker volume rm athlify-postgres-data`. This deletes the local data (see
[Configuration](docs/CONFIGURATION.md#database-migrations)).

### Dev Container

Open the repository in VS Code and choose **Reopen in Container**. It brings all
tools, installs the dependencies and generates the Relay files; then run
`aspire run`. Ports and editor setup are described in
[Configuration](docs/CONFIGURATION.md#dev-container).

## Usage

1. Add a ride in the **Activities** table, or connect Wahoo under **Settings**.
   The calendar view shows the rides by week and edits them.
2. Add bicycles, gadgets and maintenance cycles in the **Garage**, measurements
   under **Body-Stats** and incidents under **Events**.
3. Read the results on the **Dashboard**. Choose the language under
   **Settings** and the color mode in the user menu.

To fill an account with sample data instead, follow
[Sample data](docs/SEEDING.md) (needs the .NET 11 SDK).

In development, `http://localhost:5095/graphql` opens the GraphQL IDE.

Checks for contributors:

```bash
dotnet run --project src/backend/Athlify.Api.Tests   # backend tests (TUnit)
dotnet run --project src/backend/Athlify.Seed.Tests  # tests of the seed tool
cd src/frontend/athlify
npm test
npm run typecheck
npm run lint
npm run build
cd ../../..
scripts/test-e2e.sh   # end-to-end tests; needs only Bash and Docker
```

## Contributing

This is a student project by a two-person team. Work on a feature branch and
open a pull request into `develop`. There are no git hooks, so run the checks
above before committing. Keep the functional concept, the technical documents
and the glossary in sync with your change, and follow [AGENTS.md](AGENTS.md).
See the [contributing guide](docs/CONTRIBUTING.md) for details.

## Issues

Report defects and propose changes through the repository's GitHub issues and
pull requests.

## License

This repository does not declare an open-source license. All rights are
reserved unless the project owners give separate permission.
