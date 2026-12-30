# Athlify Frontend – Software Architecture Document

**Project**: Athlify
**Last Updated**: 2026-12-27
**Version**: 1.0

## Overview

The frontend provides the responsive, bilingual user interface for
Athlify's personal cycling data. It consumes the backend contract and does not
own persistence, authorization or domain calculations.

## Architecture Style

The frontend is a modular single-page application built from separate domain
views and shared presentation modules. It uses React 19, TypeScript and Vite.

## Technology Stack

| Layer                  | Technology                                                                                                                                | Status                                                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Framework              | React 19, TypeScript 6 (`tsc -b` project references), Vite 8                                                                              | Implemented                                                                                                                           |
| Components and theming | Chakra UI v3 with Emotion and `next-themes` color mode; custom "Night Ride" theme in `src/theme/`                                         | Proposed in [ADR-002](adr/ADR-002-chakra-ui-component-system.md) and [ADR-005](adr/ADR-005-theme-tokens.md)                           |
| Fonts                  | Inter (variable) and Barlow Semi Condensed, self-hosted via `@fontsource`                                                                 | Implemented                                                                                                                           |
| Styling                | Chakra UI only; Tailwind CSS was removed                                                                                                  | Proposed in [ADR-024](adr/ADR-024-chakra-only-styling.md)                                                                            |
| Charts                 | Recharts 3 behind `TrendChart`, colored through the theme's CSS variables                                                                | Implemented ([ADR-007](adr/ADR-007-domain-page-pattern.md))                                                                           |
| Routing                | `react-router-dom` v7 data mode (`createBrowserRouter`, nested app-layout route)                                                          | Proposed in [ADR-004](adr/ADR-004-react-router-data-mode.md)                                                                          |
| Localization           | i18next with react-i18next (`en` default and fallback)                                                                                        | Proposed in [ADR-003](adr/ADR-003-i18next-localization.md)                                                                            |
| Icons                  | `react-icons` (Lucide set)                                                                                                                | Implemented                                                                                                                           |
| Data grid              | AG Grid Community (`ag-grid-react`, `ag-grid-community`)                                                                                  | Implemented for Activities, Events and user management                                                                                 |
| Testing                | Vitest + React Testing Library + user-event in jsdom (`npm test`)                                                                         | Implemented                                                                                                                           |
| End-to-end tests       | Playwright against the Compose stack ([ADR-029](../adr/ADR-029-playwright-end-to-end-tests.md))                                           | Implemented for first-run setup, activity recording and the installable app (`src/e2e/`)                                                                   |
| Installable app        | `vite-plugin-pwa` (Workbox): web app manifest and a service worker for the build files                                                    | Implemented ([ADR-031](adr/ADR-031-installable-app-shell-without-offline-data.md))                                                    |
| Tooling                | ESLint 10 + typescript-eslint, Prettier; no git hooks                                                                                     | Implemented                                                                                                                           |
| Backend contract       | Hot Chocolate GraphQL                                                                                                                     | Proposed in [shared ADR-001](../adr/ADR-001-graphql-api-contract.md); IDs follow [shared ADR-006](../adr/ADR-006-relay-global-ids.md) |
| GraphQL client         | Relay (`react-relay`, `relay-compiler`, committed `schema.graphql`)                                                                       | Proposed in [ADR-007](adr/ADR-007-domain-page-pattern.md)                                                                             |
| Auth                   | Backend-owned authentication and authorization; frontend keeps the access token in memory for Relay and checks the refresh-cookie session | Session routing, login submission and logout with Relay session reset implemented                                                   |
| Hosting                | Docker Compose with static files served by ASP.NET Core                                                                                   | The combined app service serves the Vite build, provides SPA fallback and handles same-origin `/graphql/` in the same process; `public/robots.txt` and the `robots` meta tag in `index.html` block crawlers |

## System Components

```mermaid
flowchart TD
    USER[User] --> VIEWS[Frontend views and shared UI]
    VIEWS --> API[Backend API / GraphQL contract]
```

## Scope

This document describes the technical context for frontend changes. The functional big picture is in [`../../concept/CONCEPT.md`](../../concept/CONCEPT.md); shared technical decisions are listed in the concept documents.

## Current frontend state

The frontend is under `../../../src/frontend/athlify/`. It is a standalone
npm package with its own `package.json` and `package-lock.json`. It has a page for each domain area; Body-Stats is the reference for domain
pages (see [Domain page pattern](#domain-page-pattern)), and Activities and
Events are lists with editing. The Activities page lists activities
from the backend connection in AG Grid, applies URL-backed external and
column filters and multi-column server sorting, automatically loads cursor
pages while scrolling, edits supported values directly in cells, and adds,
deletes and merges activities through their respective flows.
Saved views include filters, sorting and column layout and are stored per user
on the server ([ADR-018](../adr/ADR-018-saved-views-as-opaque-jsonb.md)). The Settings page lets the
signed-in user edit their own profile, language and password, and set up the
Wahoo connection (`features/wahoo/`): their app credentials, connecting,
checking the connection on request and disconnecting. Wahoo returns to `/settings?code&state`; the panel completes the
connection once and removes the query
([ADR-022](../adr/ADR-022-wahoo-integration.md)). `WahooSyncAction` in the
Activities view bar and the connected panel open `WahooSyncDialog` (preview,
duplicate decisions, result). The action loads its own status inside a silent
boundary, so it never delays or breaks the grid, and the grid reloads its rows
after an import. Administrators
manage users (list, create, edit, set a new password, delete with a
confirmation) on `/admin/users`, reached from the User Menu; other users see a
"no access" page ([design system](DESIGN-SYSTEM.md)). The Events page lists,
creates, edits and deletes personal events, with URL-backed filters, sorting and
saved views. The Dashboard is a first iteration (see below), and the Garage
shows bicycles, gadgets and maintenance together, with optional bicycle and gadget photos
(see below).

```text
src/frontend/athlify/src/
├── main.tsx          # entry: StrictMode, Relay, Chakra Provider, RouterProvider
├── routes.tsx        # route table (RouteObject[]) shared by app and tests
├── navigation/       # paths.ts (URL constants), navItems.ts (Primary Navigation)
├── layouts/          # AppLayout, AppHeader, PrimaryNav, MobileNav, UserMenu
├── app/              # views without a domain (NotFoundPage, RouteErrorPage)
├── features/         # one folder per domain area; body-stats/ is the reference (ADR-007)
├── theme/            # Chakra system: palette, semantic tokens, fonts (ADR-005)
├── components/       # domain-free building blocks (Page, QueryBoundary, view-bar/,
│                     #   KpiTile, FormDialog, ConfirmDialog, ChipList/TagChips, Wordmark, toggles, switcher)
│   └── ui/           # generated Chakra UI snippets (provider, color-mode, toaster, tooltip; the Provider mounts the Toaster)
├── lib/              # pure functions: metrics, period, ticks, equipment names, tag colours
├── relay/            # Relay environment
├── tests/            # all Vitest tests, mirroring src/ (plus setup.ts and utils/)
├── hooks/            # shared hooks (empty)
├── types/            # shared types (empty)
├── i18n/             # i18next setup, de/en locale resources, useFormat and language helpers
```

The App Layout and routing are implemented.

The `/garage` view is a gallery of three sections, Bikes, Gadgets and
Maintenance, each a `GarageSection` with an `h2` and its own Add and
Out-of-service buttons. A single `network-only` Relay query loads up to 200
bicycles and gadgets with their maintenance cycles, distances and
server-calculated statuses. A missing connection is a page error; successful
empty connections have independent section empty states. Old `?tab=bicycles`
and `?tab=gadgets` links still render the complete overview and no longer select
tabs.

- Bikes are one horizontally scrolling row of card buttons (no snapping, a thin
  scrollbar, mouse dragging through `useDragToScroll`) with photo, names, tags, total distance,
  the bike's status and the names of the mounted gadgets in use with their worst
  status.
- Gadgets are tile buttons in a grid (three columns, one on phones) inside a box
  of a little over three rows. The grid pages through an aliased `gadgets` connection
  (`GadgetGrid_query`, `usePaginationFragment`, 12 per page, only gadgets in
  use) with `useLoadMoreOnScroll`. A reload after a change or on window focus
  asks for as many gadgets as are loaded, so the grid does not shrink. The full
  gadget list is still loaded for the dialogs, the bike cards and the badges.
- The Out-of-service button swaps a section between its current and its retired
  items (inactive intervals for Maintenance).
- The showroom has its own route, `/garage/showroom`, rendered by `GaragePage`
  under the page title "Showroom". The only URL state is `?equipment=<id>` (with `&section=maintenance` to scroll
  to the maintenance section), the target of the image of a card or tile and of the equipment
  preview card of the Activities and Events tables. A known id renders
  `GarageShowroom` from the data already loaded, so it
  only reaches the items of the page query; an unknown or missing id redirects to
  `/garage`, and `/garage?equipment=<id>` redirects to the showroom.
  `useShowroomNavigation` pushes one history entry from the gallery and replaces
  it when opening another item from the showroom, so back always returns to the gallery, and restores
  the scroll position and the focused card there. The out-of-service toggles are
  held by the page, so they survive the round trip.
- In the showroom the `Page` title is the `h1` and the item name in
  `EquipmentPanel` is an `h3`, which takes the focus. The focused section only has the back button, and none has
  Out of service. The maintenance list asks the server for the intervals of the item and of
  its related equipment (mounted gadgets or bicycles), inactive ones included; a
  toggle of the section sets `includeRelated`.
- `MountDialog` edits the mounting of the item in focus and "Take out of service"
  sets today as deactivation date. Both send the complete input of the existing
  update mutations.
- The unfiltered maintenance list (`MaintenanceList`) comes with the page query,
  so it needs no second request. A filtered list (showroom, inactive intervals)
  sends its own `network-only` query behind its own `QueryBoundary`. Both use one
  refetchable fragment on
  `maintenanceCycles(status, bike, gadget, includeRelated)` with 20 per page,
  loaded further by `useLoadMoreOnScroll` against its own scroll pane (at most
  25rem high, 20rem on phones, focusable). An opened row scrolls into view. The server
  order is kept. A reload asks for as many intervals as are loaded. The page
  query also reads the `totalCount` of inactive intervals for the section badge.
- A `MaintenanceRow` shows the name, the equipment preview card as a chip,
  `MaintenanceBar` and the actions; one row at a time opens with the dates and
  the description. The bar draws the limit at 80 % of the track, ends at twice
  the limit, fills to the further marker and names status and markers for screen
  readers; the maths are pure functions in `maintenance.ts`. Status is carried
  by color, marker text and that text alternative.
- Create, edit and delete use the existing GraphQL equipment and maintenance
  mutations, `FormDialog` and `ConfirmDialog`; successful mutations refresh the
  network-only query. No service-history records are created.
- `EquipmentFormDialog` serves bicycles and gadgets; the page treats both as
  `EquipmentItem` (shared fields through the inline fragment
  `garageEquipmentFields_item`, one `saveEquipment` / `deleteEquipment`
  entry point in `useGarageMutations.ts`). Other features that reference equipment use the
  `equipmentPreview_item` fragment from `lib/equipmentPreview.ts`. `equipmentValues.ts`
  holds the pure conversion and the client copy of the server rules; server
  errors reach the same fields through `lib/fieldErrors.ts`
  ([ADR-015](../adr/ADR-015-validation-error-contract.md)). The Garage and
  activity edit dialogs lay their fields out with `components/FormSection` and
  `components/FormColumns`.
- `MaintenanceFormDialog` does the same for maintenance cycles with
  `maintenanceValues.ts`: it requires a name, a bicycle or gadget and at least
  one positive interval, shows client and server errors under their fields and
  moves the focus to the first one. Its equipment field, like the bicycles,
  gadgets and tags of `EquipmentFormDialog`, is an `EntityPickerField`. A
  bicycle's mounted gadgets come from `Bike.gadgets` in the page query and are
  saved as the complete `gadgetIds` list. Both dialogs stay
  mounted but hidden while `GaragePage` confirms a delete. "Log service" opens a popover with Today and Yesterday, an inline calendar
  without future days and the next due values; for an inactive cycle it is an
  entry of the actions menu. A rejection is a toast and keeps the popover open.
- The page query also loads up to 200 tags. `hooks/useCreateTag`, shared with
  Activities, inserts a new tag into that list alphabetically without a refetch.
- Price, description and purchase date show in the showroom and the edit dialog.
- The showroom shows `totalDistance` and `totalTime` (moving time, formatted with
  `formatDuration`) of a bicycle or gadget. Both count only linked activities
  ([ADR-030](../adr/ADR-030-equipment-totals-from-linked-activities.md)).
- Mounting is a template for activities. `features/activities/mountedGadgets.ts`
  holds the pure rule `gadgetIdsAfterBikeChange`: choosing a bicycle adds its
  mounted gadgets (not those out of service or bought after the activity date),
  changing or removing it removes the old bicycle's gadgets and keeps the others.
  `ActivityEditDialog` and the bicycle cell of the Activities table
  (`activityCellEdit`) apply it. The Activities and calendar page queries load
  each gadget's `purchaseDate`, `deactivationDate` and `bikes` for it.
- The query selects `Bike.photoId` and `Gadget.photoId`, never photo bytes.
  `equipmentPhotoApi` uploads and removes through
  `/api/bikes/{uid}/photo` or `/api/gadgets/{uid}/photo` with the bearer token.
  `StoredImage` shows `/api/images/{photoId}` in a plain lazy `<img>` with a
  `srcSet` of the stored sizes; the image cookie authenticates it. A failed load
  refreshes the session once and then shows the fallback icon.
- `EquipmentPhotoFrame` draws the photo panel of the bicycle card, the showroom
  and the edit dialog, so the dialog previews a photo as it will be shown; it
  falls back to the bike or watch icon of its kind. `EquipmentThumbnail` shows
  the small photo on a gadget tile and in the bicycle pickers.
- `components/photo/` holds what every photo shares: `StoredImage`,
  `UserAvatar` (picture or initials), `PhotoViewer` (the full-screen view of a
  photo, from the showroom and the edit dialog), and `PhotoInput`, which checks a chosen
  file and crops it in `PhotoCropDialog` (Ark UI image cropper, longest edge at
  most 2560 px; a smaller picture is shown enlarged to fill the dialog). A quarter turn redraws the file in `rotatePhoto` and starts
  the cropper over, so the crop never has to reckon with an angle. To crop again,
  `PhotoInput` takes a file through its `cropperRef`: the chosen file before
  saving, afterwards the 2560 px copy from `loadPhoto`. PNG and WebP stay their
  kind, which keeps transparency. The header avatar is refetched when `profileEvents` reports a
  change.
- A bicycle or gadget mutation completes before a photo upload or removal. If the photo
  request fails, the page keeps the selected file and offers a photo-only
  retry; it never repeats the successful bicycle mutation. The edit form does
  not touch an existing photo unless the user chooses a replacement or
  explicitly removes it.

The `/dashboard` view loads activities, Body-Stats and Events with `fetchQuery` and
aggregates them by day, week, month or year in the browser
([ADR-014](adr/ADR-014-dashboard-client-side-aggregation.md)): filters (period, activity types,
tags, Grouping, Compare mode, Presets stored per user; a new user starts with the six Initial presets, which are plain Presets afterwards, [ADR-019](../adr/ADR-019-initial-presets-seeded-per-user.md)) in the URL, one or more charts, each with a multi-select per topic (Track, Fitness,
Body), a legend and one value axis per unit, with Event markers and an overview table. In Compare mode a second panel loads and
aggregates the Comparison range (`compare` parameter) with the same
filters, to the left of the main range (the panel grid widens to up to twice the `7xl` content
width, the filters do not) or stacked above it on narrow screens; matching charts
share one y-axis domain. The page keeps one hovered bucket as its key and range (main or
comparison); `alignBuckets` in `dashboardCompare.ts` maps it to the matching bucket of the other
range (same ISO week, month, day or year for the same period last year, same position for the
previous period, none when there is no match). Every `TrendChart` draws its own cursor and tooltip
at its panel's active bucket (`ActiveBucketMark`, placed with the Recharts
`useXAxisScale`/`usePlotArea` hooks rather than the Recharts `Tooltip`; the cursor line sits in the
Recharts `cursorLine` z-index layer and the tooltip is HTML in a layer above the SVG, so no bar,
line or dot covers it) and reports pointer moves,
and each table highlights that bucket's row (AG Grid row class) and reports hovered or focused
rows.
The two compared tables share their sort (the `sort` URL parameter, omitted for the default
period order) and their columns (`useDashboardDisplay`, which also holds the chart cards and the
table width); `useTableSync` keeps only their scroll position in step: the table the user works
in leads, and the other one follows. A Preset (`dashboardViewCodec`, version 2) stores
`{filters, sort, columns, extra: {charts, tableWidth}}`; version 1 held only the URL parameters
of the filters and is still read. Both panels lay their date header, three
charts and table on the rows of one shared CSS grid (`grid-template-rows: subgrid`), and each
card fills its row, so matching parts have the same height even when only one side shows an
empty-state hint. A card's content above its chart must not depend on the range, so that the
charts also line up; the chart cards therefore show no per-range notes such as an Event count.
The `layout` URL parameter (`rows`; absent means columns) switches `DashboardPanel` to the stacked
arrangement: per range a grid with the table (`DashboardTable fill`, stretched to the row height and,
in compare mode, titled with the range's dates instead of a separate date header),
a `DashboardSplitter` and the stacked chart cards, with Range A above Range B. The table share of
the row is the browser-local `tableWidth` preference (25–70 %), so all rows resize together.
Activities, body values and Events load separately (`useSource`). While a source still shows the
result of an earlier range or filter it reports `refreshing`, and charts and table are dimmed and
marked busy. A failed Events load only adds a notice with a retry: charts and table stay, without
Events. The `/events` view is a backend-backed domain page for
managing events. The `/settings` view is a form page (two panels, Profile and
Password) backed by `me` and the self-service `updateMe` mutation: a profile save
switches the UI language at once, a password change signs the user out (the
backend revokes all refresh tokens), and the account language is applied at the
start of every session by `AuthAndRelayProvider`. The `/settings/tags-and-types`
view lists activity types, Event types and tags (`features/settings/tags-and-types/`) and
reloads after every change. Pages that offer types or tags refetch them when the
tab gets the focus again, and filters, Saved views and Presets drop the ids of
deleted entries once the complete lists are loaded (`pruneActivityFilters`,
`pruneEventTypeFilter`). The type and tags cells of the Events grid and the type, bicycle, gadget and tag fields of the activity calendar's edit dialog use the shared entity picker (`components/entity-picker/`); the Events page loads the user's tags for it. The equipment cell of the Events grid picks one bicycle or gadget in the same picker from the user's bikes and gadgets (`EventsPageQuery`), keeps a deactivated or unloaded current one and sends `bikeId` or `gadgetId` (`equipmentLinkInput`).
The `/activities` view is a
domain page backed by the GraphQL API; its type, bicycle, wind and tag
filters are checklists of ticked values, kept in the URL as repeated parameters and exposed through
the AG Grid filter menus. No grid page puts JSON into the URL: the other column filters are
`filter.<column>.<key>` parameters and the sort is repeated `sort` parameters (`sort=-distance`).
`gridFilters` and `gridSort` of older links and remembered searches are still read and rewritten
(`components/ag-grid/flatFilterParams.ts`). The table uses the AG Grid infinite row model with cursor pages of `GRID_PAGE_SIZE` (100) rows
(`ActivitiesDataSource`) and direct cell editing for supported input fields;
add and a row's details action open `ActivityFormDialog`, which the calendar uses too. An update replaces the whole activity, so `ActivityInputSource` requires every value that would otherwise be cleared, such as `tss`. Every AG Grid table shares one keyboard model for editing ([ADR-025](adr/ADR-025-grid-keyboard-model.md)): Enter or Tab confirms and moves to the next editable cell, Escape cancels and returns the focus to the cell, and popup editors render in `CellEditorFrame`. Descriptions and comments use AG Grid's large text editor through `longTextColDef`, where Shift+Enter starts a new line. Type, bicycle, gadgets and tags use `SingleEntityPickerCellEditor` and `MultiEntityPickerCellEditor`, which share `EntityPicker`: options, their visuals, the create action and the footer link are `cellEditorParams`, and the search filters the preloaded first 200 entries in the browser. Effort, mood and wind are rating scales defined once in `features/activities/ratingScales.ts` (range, emoji per step, colour, legacy names; texts in i18n), which table, filters, sorting and the calendar dialog read. They are edited with the `ScaleSlider` (a `role="slider"` with `aria-valuetext`; arrows, Home, End, digits and Delete set the value), in the grid through `ScaleCellEditor` and in the dialog through `ScaleField`, and shown as `ScaleChip`s (number, emoji and text). The `/activities/calendar` view ([ADR-019](adr/ADR-019-activities-calendar-and-shared-filter-state.md)) loads every activity of the loaded whole weeks outside the Relay store, and more weeks while the user scrolls and builds the day buckets and week summaries in the browser; it shares the URL-backed filter state with the table (`useActivityFilterState`). Every AG Grid table explains its columns, clipped cells and icon actions through one shared tooltip ([ADR-015](adr/ADR-015-shared-table-tooltips.md)). The
`/body-stats` view is a domain page backed by the GraphQL API. State management
beyond the Relay store is a still open decision. Record it as an ADR
when it is made.

## Responsibility boundary

The frontend is responsible for navigation, presentation, input, local UI states, validation feedback and understandable presentation of backend errors. Authentication, authorization, ownership checks, persistence, TSS/Fitness calculation and Wahoo synchronization are backend responsibilities.

## Language and naming conventions

The user interface supports German and English. Visible text is maintained through translations and is not hard-coded as a single language in components. German UI text addresses the user as "du" (for example, "Hier erfasst du bald deine Velos und Gadgets."). Documentation is English-only; source code, components, variables, routes and API names are named in English.

## UI structure

The domain areas are implemented as independent views or clearly separated UI modules:

1. Login and user account
2. Dashboard
3. Activities with an editable list, immediate add and calendar
4. Garage with bicycles and gadgets
5. Body-Stats
6. Events

Shared components for navigation, filters, forms, tables, charts, dialogs and feedback should be reused.

### App Layout and routes

All views render inside the App Layout (`src/layouts/AppLayout.tsx`): a skip
link, a sticky header with the brand, the Primary Navigation and the User
Menu, and the `main` content area. Below the `md` breakpoint the Primary
Navigation moves into a drawer opened by a menu button. The User Menu holds
Settings, a Help link that opens the help site in a new tab, and the color-mode toggle. Render errors of a
view are shown inside the layout through the route `errorElement`
([ADR-004](adr/ADR-004-react-router-data-mode.md)).

Each page is its own chunk (`src/lazyPages.ts`); the `Suspense` around the
outlet shows `RouteSkeleton`, the placeholder the page shows while its data loads. The sign-in and setup pages and the layout
are in the entry script, so sign-in loads neither the grid nor the charts.
`vite.config.ts` keeps React, the router, Relay and i18next in a `vendor`
chunk. AG Grid registers only the modules listed in
`components/ag-grid/AgGridTable.tsx`. The Dashboard loads that file only once its table has rows, so its charts do not wait for the grid library.

`AppHeader` calls `layouts/useDueMaintenanceCount` once and passes the number
to `PrimaryNav` and `MobileNav`, which show it with `DueCountBadge`. The hook
fetches `dueMaintenanceCycleCount` `network-only` on every change of the path
(not of the search) and after a `changed` event of `lib/maintenanceEvents`,
which the Garage dispatches after every save, delete and logged service. It
does not suspend or throw: `null` (loading or failed) shows no badge.

The Activities navigation entry opens the view shown last, table or calendar
(`athlify.activities.lastView.v1` in the browser; `features/activities/lastActivitiesView.ts`),
and stays on the current one inside Activities.

| Path          | View                                                                                      | Navigation         |
| ------------- | ----------------------------------------------------------------------------------------- | ------------------ |
| `/`           | redirects unauthenticated users to `/login`; authenticated users continue to `/dashboard` | –                  |
| `/login`      | Login page; authenticated users are redirected to `/dashboard`; while the instance has no Administrator it redirects to `/setup` | –                  |
| `/setup`      | First-run setup page; an initialized instance redirects to `/login`                      | –                  |
| `/dashboard`  | Dashboard                                                                                 | Primary Navigation |
| `/activities` | Activities (filterable, server-sorted grid with saved views and cursor scrolling; add, edit, delete) | Primary Navigation |
| `/activities/calendar` | Activities calendar (`?month=YYYY-MM` sets the first week in view; shares the type, bicycle, tag, wind, quick and column filter parameters with `/activities`) | Via Activities and the Table \| Calendar toggle |
| `/garage`     | Garage (bicycles, gadgets and maintenance; optional bicycle and gadget photos) | Primary Navigation |
| `/garage/showroom` | Showroom of one bicycle or gadget (`?equipment=<id>`) | Garage, equipment preview card |
| `/settings/tags-and-types` | Tags and types: create, rename, delete, colour of tags, activity types and Event types, restore the initial set | Via Settings and the cell editors |
| `/body-stats` | Body-Stats (domain page; `?q=`, `?tableFrom=`, `?tableTo=`, `?filter.*` and `?sort=` select the view)                        | Primary Navigation |
| `/events`     | Events (personal event grid with filters, sorting and saved views)                         | Primary Navigation |
| `/settings`   | Settings: profile, language, password                                                     | User Menu          |
| `/admin/users` | User management (Administrators only; others see the "no access" page)                  | User Menu (Admin)  |
| any other     | Not Found page                                                                            | –                  |

The Administration entry in the User Menu is shown when `useAuth().hasRole('Admin')` is true;
the route also guards itself (`AdminRoute`), and the server enforces the role on every request.

`SetupStatusProvider` (`auth/setupStatus.tsx`) asks `GET /auth/setup/status` once per
app start, only when the login or setup route needs it. A failed request counts as
initialized, so the login form stays reachable. After a successful setup the
login page shows a success message and the new username.

A `429` from `POST /auth/login` or `POST /auth/setup` means too many failed
attempts. Both pages say in how many minutes to try again, taken from
`Retry-After` (`features/auth/tooManyAttemptsText.ts`).

The login route and all app routes check the backend session through
`POST /auth/refresh`. A `401` means the session is absent or expired; other
failures are surfaced as route errors. The refresh cookie is sent with
credentials and the Vite development server proxies `/auth` to the backend.

### Page frame

Every view wraps its content in `Page` (`src/components/Page.tsx`). It
renders the `h1` title and an actions area, and it sets the document title.
Views that the Primary Navigation names (Dashboard, Activities, Garage,
Body-Stats, Events) pass `hideTitle`: the `h1` stays for assistive technology
only, and the actions, if any, sit in a right-aligned row. Below `md`, where the
navigation is a drawer, `AppHeader` shows the current page name
(`layouts/useActiveNavItem`). The same hook gives those pages a smaller
vertical padding in `AppLayout`. Pages outside the Primary Navigation (Settings,
Tags and types, user management, the showroom) keep a visible title.

The Activities and Events grids end at the bottom of the viewport:
`InfiniteAgGridTable` with `fillViewport` measures what stands above the grid
(`useViewportFillHeight`), with a minimum of 24rem. The Body-Stats grid keeps a
bounded height, because its chart stands above it.

Its `status` prop (`ready`, `loading`, `empty`,
`error`) selects exactly one body. Children render only when the status is
`ready`, so stale content never looks like current data. Views pass their
own `emptyMessage` instead of relying on the generic default; a view that
needs an icon, a title or an action renders `PageEmptyState` itself. A page has at most one primary action (`Button` variant
`solid`) in `actions`; other actions use `outline` or `ghost`.

`PageEmptyState` and `PageErrorState` are exported for pages that find out
inside their content that there is nothing to show or that loading failed.
`QueryBoundary` connects a data component to these states: Suspense shows a
skeleton or spinner, a render error shows `PageErrorState` with a retry, and
the page header stays visible in both.

### Domain page pattern

A domain page follows [ADR-007](adr/ADR-007-domain-page-pattern.md); the
reference is `src/features/body-stats/`.

- **Data:** components that show store data declare a Relay fragment and a
  mutation selects every field those fragments read through one shared
  fragment (`useBodyStatsMutations_entry`) so that a saved record is complete
  in the store. Body-Stats reads chart and grid rows with `fetchQuery` instead.
- **Changes:** `use<Area>Mutations` adds, updates and deletes. Updates merge by
  global ID; where a list is a Relay connection, add and delete change it
  (`@prependNode`, `@deleteEdge`) once the server confirmed. Body-Stats has no
  connection: its page reloads the chart and the grid after a confirmed change.
  There is no optimistic update.
- **Merges:** a merged activity is an ordinary row (`source: MERGED`) and its
  originals are hidden by the server, so no client filter exists. The table
  ticks rows through `useSelectedRows`, and `ActivityMergeDialog` (a
  `node(id:)` query plus `useActivityMergeMutations`) shows the originals in an AG Grid table built from the page's column definitions, edited through the page's `onCellValueChanged`; the grid gets copies of the
  Relay rows because it writes an edited value into the row object. Loading and
  a failed load of the originals are shown inside the dialog, with a retry, both
  here and in the merge preview. Activities that are no longer rows of their own
  (deleted, added to a merge, split) are dropped from the ticked rows; see
  [ADR-020](../adr/ADR-020-merged-activity-as-activity-row.md).
- **Lists:** a list is a Relay connection (`@connection` in a `@refetchable`
  fragment on the page) with cursor paging from the API. A page that only needs
  the newest entries stops after the first page. Body-Stats reads its history
  chart and its grid rows outside the Relay store (see below). The body stats
  queries of the Dashboard and the Body-Stats chart ask only for the
  measurements a chart or table column shows (`@include`); the Dashboard runs
  none for a bounded range that shows no measurement. What was asked for is
  asked for again only when a measurement is missing or the range or filters
  change (`useRequestedBodyFields`), so showing fewer loads nothing.
- **View state:** filters and sort live in the URL. The selected chart
  measurements are stored with the account (`User.bodyStatsChartMetrics`, read
  and written through `useBodyStatsChartMetrics`); chart types and grouping are
  in `athlify.bodyStats.extra.v1`. The older `metric` and `chartGrouping` URL
  parameters are only read: they win for that link, are never remembered, and
  choosing in the UI removes them. The
  browser remembers whether the chart is open. A `metric`
  that an older version stored there becomes the selection of an account that
  has not chosen yet.
- **Formatting:** numbers, units and dates come from `useFormat()` in the active
  language; missing values show "—".
- **Chart:** `BodyStatsChart` is built from the Dashboard's parts: a
  `DashboardMetricCard` (collapsible section with loading, error and empty
  states of one height), a `ChartMetricSelect` for the measurements and
  `TrendChart` with series from `buildChartSeries`, so legend, tooltip, axes
  per unit and colours are the same code. The measurements are bucketed by
  `buildBodyStatsChartView` (hour up to 30 days, day up to 90 days, week up to two years, month up
  to ten years, else year; mean per bucket; `hour` is a `ChartGrouping`, not a Dashboard grouping, so it is not offered in the Dashboard picker; the user may overrule the automatic grouping with the chart's grouping buttons (the choice is remembered in the browser and a saved view stores it in `extra.grouping`; an older link's `chartGrouping` parameter, `auto` for the automatic one, still wins; only groupings with at most `MAX_CHART_BUCKETS` buckets for the span are offered, else the automatic one is used); `TrendChart` `snapToValues` snaps the hover to the nearest bucket with a value); the card title names the grouping in use ("Chart (Week)") and the explanation sits in an info popover next to it (`DashboardMetricCard` `note`, also used by the Dashboard), and the grid's `bucket` column (`BodyStatsGridColumns.tsx`, client-side `valueGetter`, not sortable or filterable) shows each row's bucket label via `useBucketLabels().full`. The chart and the grid are linked by the key of the hovered bucket (page state `activeKey`, as in the Dashboard): the chart's tooltip follows the hovered or focused row, and the grid marks the rows of the hovered bucket with `ACTIVE_ROW_CLASS` by toggling the class on the row elements (a redraw would close an open cell editor). A saved view stores the chart selection as `extra` in its payload (`BodyStatsChartSelection`, read by a `ValueCodec`; views without it leave the chart unchanged); applying a view writes the `metric` parameter in the same URL update as the filters. The chart has no date range of its own: it loads every measurement that
  matches the grid's filters (page filters and column filters, no sort) through
  `useBodyStatsChartRows`, pages of 200 with `fetchQuery` and `network-only`, oldest
  first. The page renders filters, chart and grid at once, without a page
  skeleton: each part loads its own data. A small query
  (`useBodyStatsOverview`) runs next to them and tells whether a measurement
  exists (the table's empty hint then differs) and the latest values
  for a new measurement. After an add, edit or delete the
  page loads both again.
- **Default time range:** `DEFAULT_FROM` (`now-7d`, `lib/period.ts`) is where
  Activities, Body-Stats and Events start. A URL without `from` means that
  default, `from=` means no start, and the URL formats
  (`createFlatGridUrlFormat`, `activityQuery`) leave the default out. Version 1
  Activities views have no default: one without a date stays open. For the same
  reason `migratePageStorage` writes `from=` once beside a view that was already
  chosen. A reset of the filters returns to the default. Each page
  offers "Alle anzeigen" on an empty table (`onShowAll`). `DateBoundField` sets
  `pastOnly` on `RelativeDateField`, which refuses a later date without touching
  one that is already stored.
- **Relative dates:** `lib/relativeDate.ts` parses and resolves expressions
  (`now`, `now-3d`, `now/w`; units `m h d w M y`, calendar arithmetic so that
  daylight saving does not shift days, Monday as week start) and `resolveDateKey`
  in `lib/period.ts` turns a stored value into a local `YYYY-MM-DD`. Every query
  builder resolves at build time (`dayStartIso`/`dayEndIso`, the Activities
  `localDayBounds`, the Events date filter, `validateDateRange`), so the URL,
  the grid filter model and Saved views keep the expression and the API only gets
  absolute values, so a saved view needs no new payload version for it. The Dashboard state
  exposes the resolved `range` and the stored `rangeInput`. `RelativeDateField`
  is the shared input (absolute calendar or expression with preview), and
  `GridDateFilter` replaces `agDateColumnFilter` because AG Grid's date
  component can only hold a `Date`.
- **Saved views:** `components/saved-views/useSavedViews` loads the Saved
  views of one page without suspending (`fetchQuery`, `network-only`) and saves
  updates (with an optional new name), colours, deletes or reorders them through Relay mutations. The colour is kept beside the payload, shows at once and is put back if it cannot be stored. A new order shows at once, the requests are sent one after the other, and a failure returns to the last order the server took. Each page passes a codec that turns
  its view into the opaque payload and back and sets the payload `version`;
  entries with another version are skipped
  ([ADR-018](../adr/ADR-018-saved-views-as-opaque-jsonb.md)). Every data page
  renders the same `ViewBar` (below), whose views line
  (`components/view-bar/view-line/`) shows them; `SavedViewsFeedback` shows the
  load-error (with retry) and change-error states plus a polite status region
  that announces a change. `usePageViews` builds the controls for a page from
  its saved views, the current view state and how to show and reset it
  (Activities, the grid pages and the Dashboard share it). Every switch goes
  through it: from a changed view it first asks (`switchQuestion`, shown by
  `ViewSwitchDialog`). A view, and an earlier state of the page, is applied in
  one React transition, so the choice, filters, columns and charts commit
  together and the view never shows as changed in between; `ViewLine`
  highlights the clicked view optimistically before that render. It also holds the one
  pending undo, in memory: the page's earlier state after a switch or a restore
  on the views line (none after Discard in the question), the earlier view after
  Save or Delete. A deleted view is stored again and put
  back at its place, under a copy name if its name was taken meanwhile.
  `useChosenSavedView` keeps the picked view selected while the page drifts from
  it and reports `isModified`. Leaving the page loses nothing, because the
  filters stay in the browser (`useRememberedSearch`); a view keeps no draft.
- **View bar:** `components/view-bar/ViewBar` shows a data page's controls as
  the views line and a filter line; each page passes its filters and display
  settings, once for the row and once for the phone's sheets. Grid pages use
  `GridViewBar` (`components/ag-grid/`), the Dashboard `DashboardViewBar`.
  Nothing is pinned on the phone. The layout is chosen in JavaScript
  (`useDockedLayout`), so only one of the two is mounted.
- **Views line:** `useFittingViews` measures which view buttons fit
  (`fittingViews`; the chosen one always does, and with nothing measurable all
  are shown). `useViewShortcuts` listens for Alt+Shift with a physical digit key
  (`event.code`) on the window and ignores it in fields, lists and dialogs; whether it is on is kept in
  `athlify.viewShortcuts.v1`. `useViewOrder` moves the rows of the view list by
  pointer (mouse and touch) or arrow keys, without a drag library. Each view's
  colour is `tagColorPalette(id, color)`: the stored colour, or one derived from the id.
- **Page actions:** state such as "is a row being created" lives in the grid,
  but its button belongs on one of the lines of the view bar. `PageActions`
  (`layouts/`) renders its children into one DOM node and moves that node to the
  mounted `PageActionsTarget` of its slot (`view`, `header` or `primary`), so the
  buttons stay mounted when the layout changes. Without a target or provider
  they render where they are declared. `order` sorts actions within one slot.
- **Grid page state:** Activities, Events and the Body-Stats history share
  `useGridPageState`. Each page gives a config with a `GridUrlFormat`, which
  reads and writes its URL parameters: `createFlatGridUrlFormat` for Events and
  Body-Stats, `activitiesUrlFormat` (built on `activityQuery.ts`, which the
  calendar uses too) for Activities.
- **Tables and grids:** Activities, Events and the Body-Stats history use the
  shared `AgGridTable` wrapper; no grid sorts or filters only the loaded page.
  Events and Body-Stats read rows through the infinite row model and
  `CursorInfiniteDatasource` ([ADR-013](adr/ADR-013-grid-lists-fetch-outside-the-relay-store.md)):
  the quick (note) filter, the table's own date range (`tableFrom`, `tableTo`,
  column filters and sort go to the
  server, state lives in the URL, saved views are stored per user through
  `useSavedViews`, and the column layout lives in `localStorage`
  (`athlify.bodyStats.*`). Body-Stats cells are edited inline;
  Add and a row's details action open `BodyStatsFormDialog` (Events:
  `EventFormDialog`), which starts a new measurement with the latest known
  values; `useAddedNotice` says when filters hide an added item; the delete
  confirmation remains. Activities maps grid
  filter and multi-sort changes to GraphQL variables, keeps query state in the
  URL, and automatically loads the next Relay cursor page at the scroll end.
  Its native text/date/number column filters and categorical checklist filters
  are combined with description and date-range controls above the grid. Saved
  views are presets of URL query state and column layout stored per user;
  column visibility, order, width and pinning are also saved locally. The column
  menu pins a column through the same column state (`ColumnPinMenu`, from `md` up;
  `pinLeavesRoomToScroll` keeps a third of the grid free to scroll), and every grid
  with a column menu persists `onColumnPinned`. `CursorInfiniteDatasource` sends one
  request for a block that AG Grid asks for again while it loads. A saved view
  also stores the page's Full width choice (`fullWidth`, optional in the payload); the choice
  itself is kept per page in the browser (`athlify.layout.pageWidth.v1`) by `PageWidthProvider`; the button beside "Spalten" (`FullWidthToggle`) toggles it and `FullWidthBleed` widens the table (`100cqw` of the `main` container) through `usePageFullWidth`. Reset Filters
  keeps the time range, sort and layout, while choosing "no view" restores the defaults. The "Spalten" button provides the column visibility controls on every
  grid page. `AgGridTable` owns the accessible region, busy state and theme;
  each domain grid retains its own columns, renderers, filters and row actions.
- **Full screen view:** `useTableFullScreen` reads `fullscreen=1` on the four table pages.
  Entering adds a history entry, leaving replaces it, so the filters changed inside stay.
  `AppLayout` then drops the header and the width limit, `ViewBar` adds `FullScreenBar`, and
  the grids fill the viewport. The same components stay mounted. `useRememberedSearch` never
  remembers the parameter, and URL writers that start from empty parameters call
  `keepFullScreen`.
- **Dialogs:** `FormDialog` (a bottom sheet on phones) and `ConfirmDialog`
  (`alertdialog`, Cancel focused). Neither can be dismissed while a request is
  in flight.
- **Boundaries:** `components/`, `lib/` and `relay/` do not import from
  `features/`; ESLint enforces it.

### Theme

The "Night Ride" theme ([ADR-005](adr/ADR-005-theme-tokens.md)) is derived
from the favicon's cyan-to-cobalt gradient. It is designed dark-first, and
the default color mode follows the operating system, so both modes are
tuned.

- **Color meaning:** blue (`brand`) is the app and interaction; orange
  (`spark`) is only for effort and power data such as TSS. Views use only
  semantic tokens (`bg*`, `fg*`, `border`, `brand`, `spark`, `chart.*`),
  never hex values or Chakra's built-in palettes.
- **Contrast:** text reaches at least 4.5:1 and graphics at least 3:1 in
  both modes. Brand cyan is never text in light mode. These rules are
  tested in `src/tests/theme/contrast.test.ts`.
- **Signature:** the active navigation item is marked by a skewed bar in
  the `indicator` gradient on the header's bottom edge (a vertical bar in
  the drawer). Use at most one gradient element per visible area.
- **Typography:** Chakra `Heading`s use Barlow Semi Condensed; all other
  text uses Inter. Both are self-hosted; no external font CDN. KPI numbers
  use the `kpi` text style (italic, tabular numbers) together with a unit,
  a label and a comparison period. Missing data shows "—", never `0`.
- **Charts:** series colors come from `chart.primary`, `chart.secondary`,
  `chart.effort` and `chart.form`; `secondary` and `form` never share a
  chart, and series are never distinguished by color alone. A chart shows one
  measurement; values with different units never share an axis.

## Key Components

### Domain views

- **Responsibility**: Present and edit user-facing data for authentication,
  Dashboard, Activities, Garage, Body-Stats and Events.
- **Interfaces**: Consume backend queries and mutations through the agreed API
  contract.
- **Data ownership**: Own only local presentation and interaction state.

### Shared UI modules

- **Responsibility**: Provide consistent navigation, filters, forms, tables,
  charts, dialogs and feedback.
- **Interfaces**: Reusable view-level components with bilingual labels and
  accessible interaction states.
- **Data ownership**: No persistent domain data.

## State and interaction rules

- Data-dependent pages show loading, empty, error and success states.
- Filters are passed consistently to all affected Dashboard presentations, including
  both panels of the Compare mode.
- Unsaved form changes are not shown as saved.
- Activity input fields are edited directly in their table cells; calculated
  and system-managed fields are visible but read-only.
- Sync, delete and merge operations need clear feedback; destructive actions are confirmed or made safely undoable.
- Responsive behavior is provided for desktop, tablet and smartphone.

### Installable app

`vite.config.ts` configures the manifest (English, with shortcuts to
Body-Stats and Garage) and the service worker. The worker precaches only the
build output; it has no runtime caching, and navigations to `/api`,
`/graphql`, `/auth` and `/health` do not receive the app shell. The components
in `src/app/pwa/` are mounted beside the router, so they also cover sign-in
and setup: `UpdatePrompt` offers a reload when a new version waits and checks
for one every hour, and `OfflineBanner` shows while the browser reports no
connection. The user menu offers **Install app** while the browser has an
install offer (`useInstallPrompt`). The development server runs without a
service worker.

## Data Flow

Views request data from the backend contract, render explicit loading, empty,
error and populated states, and submit mutations through backend-owned
validation. A successful mutation refreshes or updates affected views only
after the backend confirms the change.

```mermaid
flowchart LR
    API[(GraphQL API)]
    STORE[Relay store]
    PAGE[Page query]
    VIEW[Chart and table]
    MUT[Mutation hook]
    PAGE -->|loads| API
    API -->|records| STORE
    STORE -->|fragments| VIEW
    VIEW -->|user action| MUT
    MUT -->|mutation| API
    API -->|confirmed result| STORE
```

## External Integrations

| Service               | Purpose                                               | Authentication                   |
| --------------------- | ----------------------------------------------------- | -------------------------------- |
| Backend API / GraphQL | Personal data, calculations and mutations             | Application authentication       |
| Wahoo                 | Account connection (the browser visits its consent page), sync preview and import | Backend-managed OAuth/token flow |

## Security Model

- Authentication: Provided and enforced by the backend.
- Authorization: Never inferred from UI filters; backend ownership checks are
  authoritative.
- Secrets management: Credentials and tokens are not stored in frontend source
  code, documentation or fixtures.

## Scalability

- Current capacity: One user's data. The grids load cursor pages while
  scrolling; the Dashboard and the calendar aggregate activities in the browser
  ([ADR-014](adr/ADR-014-dashboard-client-side-aggregation.md)).
- Scaling strategy: Keep views and shared UI modules independently replaceable;
  defer deployment-specific scaling decisions.
- Known bottlenecks: Backend API and synchronization performance are outside
  the frontend boundary.

## ADR References

See [`../adr/README.md`](../adr/README.md) for frontend and shared decision
records.

## Development guardrails

- Before UI changes, check the backend contract and existing user stories.
- Do not hide API or persistence logic in presentation components.
- Do not duplicate domain rules in multiple components.
- Never display external data as trusted UI values without validation.
- Handle errors explicitly; do not use empty success states as fallbacks.
- Keep frontend and backend documentation synchronized when data shapes change.

## Technical detail sources

- [`../../concept/technology-stack.md`](../../concept/technology-stack.md)
- [`../../concept/architecture.md`](../../concept/architecture.md)
- [`../../concept/data-model.md`](../../concept/data-model.md)
- [`../../concept/api-design.md`](../../concept/api-design.md)
- [`../../concept/activity-management.md`](../../concept/activity-management.md)
- [`../../concept/security.md`](../../concept/security.md)
- [`../../concept/testing-deployment.md`](../../concept/testing-deployment.md)
- [`../backend/SAD.md`](../backend/SAD.md)
