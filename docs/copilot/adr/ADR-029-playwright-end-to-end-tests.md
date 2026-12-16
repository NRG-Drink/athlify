# ADR-029: Playwright runs a small end-to-end suite against the Compose stack

**Date**: 2026-12-13
**Status**: Proposed
**Deciders**: Project team (pending review)

## Context

The frontend has Vitest and React Testing Library tests in jsdom with Relay
payloads mocked. The backend has TUnit endpoint tests against the GraphQL
endpoint on EF Core InMemory and SQLite. No test runs the built frontend
against the real backend in a real browser, although
[`testing-deployment.md`](../../concept/testing-deployment.md) lists
end-to-end tests for sign-in, synchronization, activity management and the
Dashboard. Issue [#204](https://github.com/NRG-Drink/athlify/issues/204)
asks whether Playwright fits that level.

Some behavior can only be checked in a real browser that talks to the real
backend:

- **Session**: the refresh token is an HttpOnly cookie, and requests use
  `credentials: 'include'`. Cookie path, `SameSite` and `Secure`, restoring the
  session after a reload, rotation with two tabs and clearing the cookie at
  sign-out are mocked in jsdom and not exercised by the endpoint tests.
- **Runtime contract**: Relay tests use hand-written payloads and endpoint
  tests send raw GraphQL. Only an end-to-end test shows that a mutation from
  the UI reaches the backend and that the UI shows the real response,
  including error codes and authorization failures.
- **Ownership through the UI**: two browser contexts signed in as two users
  at the same time show that one user never sees the other's activities,
  equipment or bicycle photos.
- **First-run setup**: the redirect to setup on an empty database, the
  administrator account, the notice on the sign-in page and that setup
  cannot run twice.
- **Layout**: jsdom has no layout. AG Grid virtualization, dialogs on phone
  widths, chart sizes and the light and dark themes need real rendering.
  [`LEARNINGS.md`](../frontend/LEARNINGS.md) records bugs that jsdom missed and
  a manual geckodriver workaround.
- **Bicycle photo upload**: a real multipart upload through the file chooser,
  the size and type limits of the server and the image rendering.
- **Deployment**: the static build served by the application container, a
  reload on a deep link such as `/garage`, same-origin GraphQL and migrations
  at startup.
- **Later topics**: accessibility checks on real CSS (contrast, focus order,
  [#174](https://github.com/NRG-Drink/athlify/issues/174)) and the progressive
  web app ([#203](https://github.com/NRG-Drink/athlify/issues/203): service
  worker, offline use, installability).

A spike for the submission triage ran Playwright from its official Docker
image against the Compose stack (see
[`SUBMISSION-TRIAGE.md`](../../review/SUBMISSION-TRIAGE.md#playwright-evaluation-204)).
It controlled window size, language and color scheme without installing a
browser. Role and label selectors worked with the German texts from the
locale file. Friction: hidden checkbox inputs needed a forced click, AG Grid
renders only the visible rows and columns, and assertions right after a
mutation read old values unless they wait for the expected text.

## Options Considered

### Option 1: No end-to-end tests

- Pros: No extra tooling, CI time or flaky tests.
- Cons: The gaps above stay untested; layout is checked by hand only.

### Option 2: Vitest browser mode

- Pros: Reuses the Vitest runner and the existing component tests in a real
  browser.
- Cons: Renders single components; it does not drive the deployed app, the
  backend, cookies across reloads or several users at once.

### Option 3: Selenium or WebDriver (as used manually with geckodriver)

- Pros: Already tried once in this project; standard protocol.
- Cons: No built-in waiting, tracing, browser contexts or viewport and
  locale emulation; driver binaries must be managed; Firefox cannot be
  narrower than about 500 px, so phone widths need an `iframe`.

### Option 4: Playwright

- Pros: Chromium, Firefox and WebKit with one API; isolated browser contexts
  for several users; `storageState` to reuse a session; viewport, locale and
  color-scheme emulation; automatic waiting, traces and screenshots on
  failure; official Docker image; `@axe-core/playwright` for accessibility.
- Cons: Another tool and runner to maintain; needs the full stack, which
  adds CI time; tests through the UI are slower and more brittle than
  component tests.

## Decision

**Chosen**: Option 4 — Playwright, for a small suite of user journeys.

The suite checks what only the full stack in a real browser can show:
sessions, the runtime contract, ownership through the UI, layout and the
deployed app. It is not a coverage tool; calculations and component behavior
stay in Vitest and TUnit, where they are faster and more reliable.

## Consequences

### Positive

- Sign-in, ownership and deployment regressions are caught before release.
- Responsive and theme checks become repeatable instead of manual.
- The same setup can later carry accessibility and progressive web app
  checks.

### Negative / Trade-offs

- CI needs the Compose stack with PostgreSQL, which adds several minutes.
- UI tests can be flaky; the spike's friction points need care.
- Visible texts and roles become part of what tests depend on.

## Implementation Notes

- Keep the suite small, about five to ten specs. First candidates: first-run
  setup; sign-in and session restore after a reload; creating and editing an
  activity; a bicycle with a photo; two-user ownership isolation; one check at
  a phone width.
- Not end-to-end: fitness and TSS calculations, grid filter logic, form
  validation and locale key parity. Wahoo synchronization calls Wahoo from the
  server, so only the connect and callback UI is a candidate, with a fake
  Wahoo server; the import rules stay in backend tests.
- The suite is its own npm package in `src/e2e/`, so the frontend install,
  Vitest discovery and the application image stay unchanged.
- [`scripts/test-e2e.sh`](../../../scripts/test-e2e.sh) is the only entry
  point, locally and in CI. Each run builds a Compose project of its own with an
  empty database, reads the setup token from the application log and removes the
  stack afterwards.
- The browser runs in the official Playwright Docker image and shares the
  application's network namespace
  ([`compose.e2e.yaml`](../../../compose.e2e.yaml)), because the refresh cookie
  is `Secure` and plain HTTP therefore works on `localhost` only.
- The first journeys run in Chromium at a desktop size. A phone-width project,
  Firefox, WebKit and screenshot comparison are added only when needed; compare
  screenshots only inside the Docker image, because fonts differ between
  operating systems.
- First-run setup is a journey of its own that the other journeys depend on.
  Every test signs in itself. Do not share a stored `storageState`: refresh
  tokens rotate, and replaying a rotated token revokes the whole family.
- Each journey runs axe (WCAG 2.2 A and AA) on the states it visits, in light
  and dark mode, and fails on serious or critical violations. Checks that axe
  cannot decide do not fail, so this is no conformance claim
  ([#174](https://github.com/NRG-Drink/athlify/issues/174)).
- Use the `de-DE` locale and take expected texts from `de.json`, as the
  component tests do. Select by role and label.
- After a mutation, wait for the expected text or state instead of reading
  values at once. Scroll AG Grid rows and columns into view before asserting.
- CI runs the suite on pull requests in a workflow of its own
  (`ci-cd.e2e.yml`), which can also be started by hand. It is not a required
  check until it has proven stable.
