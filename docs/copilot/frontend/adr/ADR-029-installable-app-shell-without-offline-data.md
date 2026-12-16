# ADR-029: Installable app shell without offline data

**Date**: 2026-12-13
**Status**: Proposed
**Deciders**: Frontend team (pending review)

## Context

Athlify is a self-hosted, responsive web app that must be practical on a
smartphone ([CONCEPT.md](../../../concept/CONCEPT.md)). It cannot be
distributed through an app store. Issue #203 asked whether PWA support fits;
the findings are in the [PWA evaluation](../../../PWA-EVALUATION.md).

Relay keeps its store in memory and talks GraphQL over `POST /graphql`, the
access token lives only in memory and the refresh token in a cookie. A service
worker, once registered, stays on users' devices and controls every later
page load, so the scope chosen now is costly to change.

## Options Considered

### Option 1: No PWA

- Pros: No change, no service worker to maintain.
- Cons: No home-screen app and no standalone window on phones.

### Option 2: Installable app shell without offline data

- Pros: Install and standalone window; faster start from precached build
  files; no user data stored on the device; small effort.
- Cons: No offline use; a service worker update flow is needed.

### Option 3: Offline-capable app with data caching and background sync

- Pros: Data readable and editable without a connection.
- Cons: Needs a persisted Relay store or a separate cache, queued mutations and
  conflict handling; personal health data stored on the device; much larger
  effort and test surface.

## Decision

**Chosen**: Option 2, pending review. The service worker precaches only the
hashed static build output and the app shell. It never caches responses from
`/graphql`, `/api` or `/auth`, and navigations to those paths are not served
from the fallback. Updates are applied after the user confirms a
"new version available" prompt.

## Consequences

- `vite-plugin-pwa` generates the manifest and the service worker; the
  manifest and icons are added to the frontend.
- The backend serves `sw.js`, `manifest.webmanifest` and `index.html` with
  `Cache-Control: no-cache`, and production runs over HTTPS.
- The update prompt and an offline notice are new UI strings in `de.json` and
  `en.json`.
- Sign-out needs no cache cleanup because no user data is cached.
- A replacement service worker that unregisters itself must be prepared, so
  the feature can be rolled back.
- Offline data, background sync and push notifications need a new ADR.
