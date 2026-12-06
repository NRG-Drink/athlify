# Athlify Frontend – Copilot documentation

These files provide GitHub Copilot with the project context required for safe
and consistent changes. They are not an additional domain specification, but a
compact working index.

Start with the repository-wide [AI documentation index](../README.md)
for source authority, loading order and update triggers.

## Source hierarchy

When statements conflict, use this order:

1. The user's concrete task.
2. `../../../AGENTS.md` and `.agents/` for working rules.
3. [`../../concept/CONCEPT.md`](../../concept/CONCEPT.md) for the functional scope.
4. The concept documents for technical decisions.
5. The existing frontend code for the actually implemented state.
6. These files as summarized frontend context.

If a requirement is not supported by these sources, do not invent a function. Document the gap as an open question or technical decision.

## Files

| File | Purpose |
|---|---|
| [`PRD.md`](PRD.md) | Product scope, priorities, acceptance criteria and explicit non-goals |
| [`SAD.md`](SAD.md) | Frontend architecture, UI states and boundaries for code changes |
| [`../../GLOSSARY.md`](../../GLOSSARY.md) | Shared binding terminology; update it in the same change when adding terminology |
| [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md) | Brand book for the "Night Ride" theme: voice, colour meanings, type, spacing, states and components to reuse; loaded by `plan-design-review` and build agents |
| [`LEARNINGS.md`](LEARNINGS.md) | Verified findings and recurring pitfalls, recorded as dated one-line entries; actively review it at the end of every task and maintain it when new durable learnings arise |
| [`TSS-MANUAL-TEST.md`](TSS-MANUAL-TEST.md) | Manual test checklist for TSS and fitness with the matching seed data (issue #202) |
| [`user-tests/README.md`](user-tests/README.md) | Method, tasks, questionnaire and findings of the usability tests (issue #254) |
| [`../adr/README.md`](../adr/README.md) | Shared cross-cutting architecture decisions |

## Rules for Copilot

- The application is bilingual: German and English. Documentation under `docs/` is English-only; code, identifiers, API names and technical terms are written in English.
- Keep functional requirements in the root concept technology-independent.
- Document framework, database, API and persistence details in `../../concept/` or in the code, not in the root concept.
- The frontend consumes the backend contract; it must not duplicate domain rules only in components or guess backend data models.
- Every view needs loading, empty, error and success states. Actions must provide clear feedback to users.
- Responsive layouts, keyboard operation, sufficient contrast and understandable labels are part of domain quality.
- Check the existing structure and conventions first; do not introduce a new architecture alongside the existing one.
- The project is a two-person open-source student project. Changes must remain small, traceable and realistic to implement.
- Personal training, body and Event data always belongs to the logged-in user. Never mix data between users.
- Do not add a public project or documentation website, demo mode or subscription feature to the implicit scope.
- When changing a domain function, check the affected user stories and technical detail documents for consistency.
- Check documentation changes with `git diff --check`; for code changes, use the tests and build commands already present in the repository.
- At the end of every task, check whether a new, verified and durable frontend learning has emerged. If so, update `LEARNINGS.md` in the same change; otherwise leave it unchanged.
- Record each learning as one dated line using the shared [`learnings-template.md`](../../../.agents/skills/project-docs/references/learnings-template.md) format.
- For conceptual changes, inspect the entire `docs/` tree and keep affected shared concept documents, user stories, glossary, frontend/backend context and links synchronized.
- For a difficult-to-reverse frontend decision, check the ADR index and create an ADR, or create a new ADR superseding an existing Accepted ADR, without waiting for a separate request.

## Current implementation status

The frontend is under `../../../src/frontend/athlify/`. It uses React 19,
TypeScript, Vite, Chakra UI v3, Tailwind CSS v4, react-router-dom and
i18next. It provides the App Layout (header with Primary Navigation, User
Menu with sign-out and color mode, mobile drawer), the `Page` frame,
the "Night Ride" theme in `src/theme/`
([ADR-005](adr/ADR-005-theme-tokens.md)), plus the Body-Stats domain page
([ADR-007](adr/ADR-007-domain-page-pattern.md)): a chart of the
selected measurement for the measurements the history table lists, and a history table with add,
edit and delete against the backend API. New entries are prefilled from the
entry with the newest date. The Activities calendar is a second page for the same activities ([ADR-019](adr/ADR-019-activities-calendar-and-shared-filter-state.md)). The Activities page is an AG Grid on the infinite row model backed by the
`activities` connection, with URL-backed description/date/column filters and
multi-column server sorting, saved views stored per user, configurable columns,
separate filter/table resets and cursor pages that load while scrolling.
New activities are temporarily pinned above current results; input values are
edited directly in their grid cells, while add creates a pinned row for inline
completion; delete uses a confirmation
([ADR-013](adr/ADR-013-grid-lists-fetch-outside-the-relay-store.md)). The Dashboard aggregates activities, Body-Stats and Events in the browser
([ADR-014](adr/ADR-014-dashboard-client-side-aggregation.md)); the Garage
presents bicycles, gadgets and maintenance together, with CRUD flows and
optional bicycle photos. The Settings page lets the signed-in user edit their own
profile, language and password. The Body-Stats history is an AG Grid with URL-backed filters, saved views stored per user, configurable columns, pinned rows, form-free creation of a pinned measurement and inline editing ([ADR-013](adr/ADR-013-grid-lists-fetch-outside-the-relay-store.md)). The Events page uses the backend API to list,
create, edit and delete personal events, with URL-backed filters and saved
views. The backend is under `../../../src/backend/`. See
[`SAD.md`](SAD.md) for the folder layout and open decisions. Do not present
the exploration UI as completed product functionality.

Verify frontend changes with `npm test`, `npm run typecheck`, `npm run lint`
and `npm run build` in `src/frontend/athlify/`. There are no git hooks, so
run these checks yourself before committing.
