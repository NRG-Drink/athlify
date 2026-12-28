# Installable app (PWA)

For developers and whoever hosts Athlify: what the Progressive Web App part
does, how it works and how to change it. The user guide is
[Install Athlify](https://nrg-drink.github.io/athlify/getting-started/install/),
the decision is recorded in
[ADR-031](copilot/frontend/adr/ADR-031-installable-app-shell-without-offline-data.md).

## What it does and does not do

| It does | It does not |
| --- | --- |
| Install to the home screen or desktop, in its own window, also from the user menu | Work offline with data |
| Offer shortcuts to Body-Stats and Garage | Synchronize in the background |
| Keep the build files on the device for a faster start | Send push notifications |
| Offer a reload when a new version is ready | Store responses of the API on the device |
| Say when the device is offline | |

Offline data, background sync and push notifications need a new ADR.

## How it works

| Part | Where | Purpose |
| --- | --- | --- |
| Manifest and worker settings | [`vite.config.ts`](../src/frontend/athlify/vite.config.ts) | `vite-plugin-pwa` generates `manifest.webmanifest` and `sw.js` and adds the manifest link to the built `index.html` |
| Icons | [`public/`](../src/frontend/athlify/public/) | PNG files rendered once: `pwa-192.png` and `pwa-512.png` (desktop, no background) from `favicon.svg`, `apple-touch-icon.png` from `app-icon.svg`, `pwa-maskable-512.png` from `app-icon-maskable.svg`, which keeps the logo inside the area Android never crops |
| Messages and install entry | [`src/app/pwa/`](../src/frontend/athlify/src/app/pwa/) | Update prompt with an hourly check, offline notice, the stored install offer behind **Install app** |
| Cache headers | [`FrontendFilesExtensions.cs`](../src/backend/Athlify.Api/Hosting/FrontendFilesExtensions.cs) | `Cache-Control: no-cache` for `index.html`, `sw.js` and `manifest.webmanifest`, one year and `immutable` for `/assets/` |

The service worker downloads every build file when it is installed and answers
page navigations with the cached `index.html`. Requests to `/api`, `/graphql`,
`/auth` and `/health` always go to the server. A new worker waits until the user
selects the reload action, or until all windows of the app are closed.

**Install app** in the user menu appears only after the browser sends
`beforeinstallprompt`, which Chromium browsers do and Safari and Firefox do
not. Keeping that offer for the menu also suppresses the browser's own install
banner on Android.

The build fails if a file is larger than `PRECACHE_FILE_LIMIT_BYTES`.

## Try it locally

The development server has no manifest and no service worker. With
`aspire run`, start the resource **react-preview** in the dashboard: it builds
the frontend and serves it on port 4173, against the same API. It does not
rebuild on changes, so restart it to see one. Both frontends use the
`localhost` sign-in cookie, so signing out of one also signs you out of the
other.

Without Aspire, build and preview, with the API running for sign-in:

```bash
npm --prefix src/frontend/athlify run build
npm --prefix src/frontend/athlify run preview
```

Only one preview of the project can run at a time. The preview does not send
the cache headers of the API; the
[Docker Compose stack](CONFIGURATION.md#docker-compose-deployment) does.

In the browser's developer tools, **Application** shows the manifest, the
service worker and the cache.

## Hosting

- Browsers install the app and run the worker only over HTTPS or on
  `localhost`.
- A reverse proxy must not replace the `Cache-Control` headers of the API.

## Remove the service worker

A registered worker stays on users' devices, so deleting the code is not enough.
Release once with `selfDestroying: true` in the `VitePWA` options: that worker
unregisters itself and deletes the cached files. Keep that release available
until the devices have opened the app once.

## Tests

| What | Where |
| --- | --- |
| Update prompt, offline notice and install offer | `src/frontend/athlify/src/tests/app/` |
| Cache headers and manifest type | `src/backend/Athlify.Api.Tests/Hosting/FrontendFilesTests.cs` |
| Install, cache contents, offline start | [`pwa.spec.ts`](../src/e2e/tests/pwa.spec.ts) |

No test covers an update from one version to the next, which needs two builds.
Check it by hand after changing the worker settings.
