# PWA Evaluation

**Date**: 2026-12-13
**Issue**: [#203 Evaluate PWA support for the app](https://github.com/NRG-Drink/athlify/issues/203)
**Decision record**: [ADR-031](copilot/frontend/adr/ADR-031-installable-app-shell-without-offline-data.md) (Accepted)
**Status**: Implemented with [#327](https://github.com/NRG-Drink/athlify/issues/327). The sections below describe the state before that.

This document assesses whether Athlify should become a Progressive Web App
(PWA), which PWA features are worth building and what an implementation
requires.

## Recommendation

Make Athlify an **installable app shell without offline data**:

- a web app manifest and icons, so the app can be installed to the home
  screen and opens in its own window;
- a service worker that precaches only the static, versioned build files;
- a "new version available" prompt and an offline notice.

Offline data, background sync and push notifications are out of scope for now.
The expected effort is about one to two days of frontend and hosting work plus
documentation.

## Why a PWA fits

- **Phone use is a stated requirement.** The quality requirements in
  [CONCEPT.md](concept/CONCEPT.md) require the app to be practical on desktop,
  tablet and smartphone. Several tasks are short phone tasks: entering body
  stats, logging a service in the Garage and checking due maintenance, which
  the mobile navigation already shows as a badge.
- **There is no app-store route.** Athlify is self-hosted and blocked from
  search engines (`X-Robots-Tag`, `robots.txt`, `noindex` meta tag).
  Installing from the browser is the only way to get a home-screen app, and it
  needs no store account or native build.
- **The groundwork exists.** `index.html` sets the viewport and light and dark
  `theme-color`, the layout is responsive, and the backend's SPA fallback
  (`FrontendFilesExtensions.SpaFallbackPattern`) only matches paths without a
  file extension, so `sw.js` and `manifest.webmanifest` are served as files.

## Current state

| Aspect | State | PWA relevance |
|---|---|---|
| Build | Vite 8, React 19, `vite build` into static files | A Vite PWA plugin can generate the manifest and service worker |
| Data | Relay with an in-memory store; GraphQL over `POST /graphql` | POST responses cannot be cached by a service worker; no persisted store |
| Auth | Access token in memory (`tokenStore`); refresh through `/auth/refresh` with `credentials: 'include'` | Nothing sensitive lives in cacheable storage; installed iOS apps keep their own cookies |
| Hosting | ASP.NET Core `UseStaticFiles` plus an SPA fallback to `index.html` | Needs `no-cache` headers for the shell files and HTTPS in production |
| Icons | Only `public/favicon.svg` | Raster and maskable icons must be added |
| Localization | i18next, German and English | A manifest has one language; new UI strings need both locales |

## Feature assessment

| Feature | Verdict | Reason |
|---|---|---|
| Web app manifest and icons (install, standalone window) | **Build** | Most of the user value for little work |
| Service worker precaching the static build files | **Build** | Faster start; current Chromium browsers no longer require it for installation |
| Update prompt ("new version available, reload") | **Build** | Prevents users from running old code after a deploy |
| Offline notice | **Build** | Clearer than failing GraphQL requests |
| Manifest shortcuts (for example body stats, Garage) | Optional | Small effort, useful on a phone |
| Share target (share a file into Athlify) | Later | Only useful once a file import flow exists |
| Push notifications (for example maintenance due) | Not now | Needs push keys, stored subscriptions in the backend and a permission flow; on iOS only for installed apps |
| Offline data and background sync | **No** | Relay's store is in memory and GraphQL uses POST; offline edits need conflict handling; personal health data would be stored on the device |

## Required work

### Frontend

1. Add `vite-plugin-pwa` (Workbox) with a generated service worker and
   `registerType: 'prompt'`.
2. Precache only the hashed build output. Set `navigateFallback` to
   `index.html` with a denylist for `/api`, `/graphql` and `/auth`. Add no
   runtime caching for `/graphql` or `/auth`.
3. Manifest: `name` and `short_name` "Athlify", `start_url` and `scope` `/`,
   `display: standalone`, theme and background colors from the theme tokens
   ([ADR-005](copilot/frontend/adr/ADR-005-theme-tokens.md)), icons at 192 px,
   512 px and 512 px maskable, derived from the brand mark.
4. `index.html`: `apple-touch-icon` and the Apple web-app meta tags.
5. An update toast and an offline banner, with keys in both `de.json` and
   `en.json`.
6. Optional: manifest shortcuts for frequent phone tasks.

### Backend and hosting

1. Serve `sw.js`, `manifest.webmanifest` and `index.html` with
   `Cache-Control: no-cache`, so a deploy reaches users on their next visit.
2. Verify that `UseStaticFiles` returns `application/manifest+json` for
   `.webmanifest`; register the type if it does not.
3. Run production over HTTPS; service workers only register on secure origins
   and `localhost`. The local dev certificate described in
   [CONFIGURATION.md](CONFIGURATION.md) covers local testing.

### Authentication

- On iOS an installed app has its own cookie storage, separate from Safari, so
  users sign in once more in the installed app. This needs a note in the user
  documentation, not a code change.
- Because no user data is cached, sign-out needs no extra cache cleanup. This
  holds only as long as the service worker caches nothing from `/graphql`,
  `/api` or `/auth`.

### Tests

- Mock the plugin's `virtual:pwa-register` module in Vitest.
- Test the update toast and the offline banner.
- Check installability once by hand with the Lighthouse or browser DevTools
  application panel, on Android Chrome and iOS Safari.

### Documentation

- Accept or revise [ADR-031](copilot/frontend/adr/ADR-031-installable-app-shell-without-offline-data.md).
- Update the frontend [SAD](copilot/frontend/SAD.md), the quality requirements
  in [CONCEPT.md](concept/CONCEPT.md) and the [glossary](GLOSSARY.md)
  (installable app, service worker, app shell) when the feature is built.

## Risks and limitations

- **Stale code after a deploy.** A service worker keeps serving the cached
  shell until it updates. Mitigation: the update prompt plus `no-cache` headers
  on the shell files.
- **Hard to undo.** A registered service worker stays on users' devices.
  Rolling back needs a replacement service worker that unregisters itself;
  this plan should be ready before the first release.
- **iOS limits.** Installation is manual (Share, then Add to Home Screen),
  storage can be evicted, and push works only for installed apps.
- **No offline work.** Users see the app shell and an offline notice, not
  their data.
