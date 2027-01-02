# Extra Effort Beyond the Requirements

> Draft: rough categories for
> [issue 360](https://github.com/NRG-Drink/athlify/issues/360). The entries are
> not yet complete or backed by evidence.

The baselines are the
[Projekt 2 assignment](administration/Projekt_2.pdf) and our
[project proposal](administration/mail_submit-project.md).

## 1. Features beyond the proposal

- Saved views for tables (filters and table columns)
- Activity calendar
- Editing directly in the table
- Own tags and activity types
- Bicycle photos
- Wahoo import shows likely duplicates before it writes anything (the import
  itself replaces the proposed Strava synchronization and is not yet verified
  against Wahoo)

## 2. Usability and accessibility

- Self-tested WCAG 2.2 AA conformance
- Keyboard operation of the tables
- In-page help for fitness metrics
- Light and dark mode

## 3. Multilingual user interface

- German and English (optional in the proposal)

## 4. Own backend and API

More than the assignment expects, but part of the proposal.

- ASP.NET Core with a GraphQL API
- PostgreSQL with migrations
- Server-side paging, filtering and sorting
- Ownership checks on every record

## 5. Testing and quality

- End-to-end tests with automated accessibility checks
- Frontend and backend tests
- Coverage reports

## 6. CI/CD and operations

- Test and publish pipelines
- Container image and versioned releases
- Dependabot updates
- Docker Compose stack
- Dev Container

## 7. Developer tooling

- [Seed tool](SEEDING.md) with a terminal user interface for sample data

## 8. AI-assisted development setup

- `AGENTS.md` and agent skills
- Product requirements, software architecture and architecture decision records
- Learnings that agents read and extend
