# Athlify — Glossary

> Definitions of the domain, technical and product terms used across Athlify
> documentation. Link to this glossary rather than redefining a term elsewhere.
>
> Tag legend: **(open)** meaning still requires a product or technical
> decision.

## A — C

**Account language** — The language stored on a user's account. Saving it on the
  Settings page switches the interface at once, and it is applied at the start
  of every session (after sign-in and after a reload). The language is chosen on the
  Settings page only. See
  [`CONCEPT.md`](concept/CONCEPT.md#38-settings-and-language).

**Activity** — A single cycling session, entered manually or imported from
Wahoo. See [`activity-management.md`](concept/activity-management.md).

**Activity type** (German "Typ") — A kind of ride that the user defines, such
  as road, gravel or indoor, with one of the predefined tag colours. An
  activity has at most one. Tables and pickers show it in that colour. See
  [`data-model.md`](concept/data-model.md).

**Activity name** — The optional short title of an activity (`name`, German
  *Name*, at most 150 characters), shown in its own table column next to the
  date and used as the title of calendar cards. It is filterable but not
  sortable; the longer *description* stays a separate note. Wahoo imports take
  the workout name; a merge keeps the first original's name. See
  [`activity-management.md`](concept/activity-management.md).

**Administrator** — A User with all regular personal-area permissions plus
  permission to manage user accounts. See [`CONCEPT.md`](concept/CONCEPT.md).

**API contract** — The agreed inputs, outputs, errors and permission rules
  exchanged between frontend and backend. See [`api-design.md`](concept/api-design.md).

**App Layout** — The shared frame around every view: a skip link, a header
  with the brand, the Primary Navigation and the User Menu, and the main
  content area. See [`SAD.md`](copilot/frontend/SAD.md#app-layout-and-routes).

**App shell** — The build files of the frontend (page, scripts, styles,
  fonts and images) without any user data. The service worker keeps a copy of
  it on the device. See
  [ADR-031](copilot/frontend/adr/ADR-031-installable-app-shell-without-offline-data.md).

**ATL / Fatigue** — Acute Training Load, representing short-term training load.
  Shown as "Fatigue (ATL)" in English and "Müdigkeit (ATL)" in German; its unit
  is ATL, for example "Fatigue: 40 ATL". See [`CONCEPT.md`](concept/CONCEPT.md).

**Bicycle photo** — The optional, replaceable primary image of a bicycle in the
  Garage. Each bicycle has at most one, stored as an image in sizes with
  a long edge of 200, 600, 1200 and 2560 px. Selecting it in the showroom or the edit dialog opens the
  large view (German "Großansicht"). A small image-only cookie lets the browser load it. See
  [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Avatar** — The optional profile picture of a user (German "Profilbild"), shown in the
  user menu and the user list; without one the initials are shown. Visible to its user and to
  Administrators. See [`CONCEPT.md`](concept/CONCEPT.md#38-settings-and-language).

**Bike** — A bicycle in the Garage. "Bike" (German "Fahrrad") is the name in the app, the
  API (`Bike`, `bikes`), the database (`Bikes`) and the code; the former name
  "vehicle" is no longer used. Old links and saved views that still say `vehicle` keep working.
  See [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Body Metrics** — Personal measurements such as weight, body-fat, muscle and
  water percentage, and bone mass. See [`data-model.md`](concept/data-model.md).

**Body-Stats** — Personal body measurements recorded at multiple points in time.
  See [`CONCEPT.md`](concept/CONCEPT.md).

**Body-Stats chart** — The collapsible chart on the Body-Stats page. It draws
  any number of selected measurements together in one diagram, like the
  Dashboard chart, for exactly the measurements the history grid lists, so it
  follows the grid's filters. The selected measurements are stored with the
  account. Its points are means per period (hour, day, week, month or year, chosen
  by the span); the grid's **Period** column names the period of each row. See
  [`CONCEPT.md`](concept/CONCEPT.md).

**Calendar view** — The separate Activities page `/activities/calendar` that shows the
  activities as an endlessly scrolling list of whole Monday-to-Sunday weeks, under the same
  filters as the table. The header shows the month in view (a button that opens a month picker), Today and previous and next week
  buttons; weeks load while scrolling. It has no month total.

**Day bucket** — One day of the calendar view: a header with the date and one card per
  activity of that day. It scrolls vertically when the cards do not fit.

**Rating scale** — A whole-number scale of an activity (effort, mood, wind)
  whose every step has a number, an emoji and a translated text, shown together.
  See [`activity-management.md`](concept/activity-management.md).

**Week summary** — The column after the seven days of a calendar week with its ISO week number
  (CW), the week's time,
  distance, TSS, elevation gain, fitness, fatigue and form, computed from the activities that
  match the active filters.

**Table | Calendar toggle** — The switch on the Activities page and the calendar page that
  moves between both views and keeps the shared filter parameters.

**Pinned column** — A table column the user keeps at the left or right edge
  while the other columns scroll, set in the column menu (German **angeheftet**).
  Rows cannot be pinned.

**Column hint** — The tooltip of a data table column header that explains the column: its
  unit, how the value is calculated and, on the Dashboard, how periods are grouped.
  Every column of the Dashboard, Activities, Body-Stats and Events tables has one.
  See also **Truncated-cell tooltip**.

**Color mode** — The light or dark appearance of the user interface, which the
  user can switch in the User Menu. See
  [ADR-002](copilot/frontend/adr/ADR-002-chakra-ui-component-system.md).

**Compare mode** — A Dashboard mode that shows two panels side by side, Range B
  (the Comparison range) on the left and Range A (the selected period or date range)
  on the right, each with its own metrics, charts and overview table. Both use the
  same Grouping and filters, matching charts share one value scale, and the two
  overview tables scroll, sort and show or hide columns together. Pointing at a bucket
  also marks the matching bucket of the other range: the same calendar week, month,
  day or year for the same period last year, the same position for the previous period.

**Comparison range** — Range B of the Compare mode: the same period last year or the
  previous period of the same length. A range without a start date has no
  comparison.

**CTL / Fitness** — Chronic Training Load, representing long-term training load.
  Shown as "Fitness (CTL)" in English and German; its unit is CTL, for example
  "Fitness: 12 CTL". See [`CONCEPT.md`](concept/CONCEPT.md).

## D — F

**Dashboard** — The central analysis view containing metrics, charts, filters and
  timeline information. It shows Track, Fitness and Body Metrics as charts and an
  overview table, grouped by a Grouping, with Events marked in the charts. See
  [`CONCEPT.md`](concept/CONCEPT.md) and
  [ADR-014](copilot/frontend/adr/ADR-014-dashboard-client-side-aggregation.md).

**Grouping** — The bucket size of the Dashboard: day, week (ISO, Monday), month or
  year. Activities are summed and Body-Stats averaged per bucket.

**Dashboard layout** — How the Dashboard arranges its ranges: side by side (each range
  is a column of charts with its table below; the default) or stacked (each range is a
  row with the overview table on the left and its charts on the right). See
  [`CONCEPT.md`](concept/CONCEPT.md).

**Event marker** — A line (single-day Event) or band (Event with an end date) drawn in
  the Dashboard charts at the bucket of the Event, so that changes such as an accident
  can be related to the data.

**View bar** — The controls of Dashboard, Activities, Body-Stats and Events: the
  **Views line** and below it the filter line. The filters come first (search,
  "Von", "Bis", and types and tags on the Dashboard) with one "Zurücksetzen", then
  the **Display settings** and the page actions. On the Dashboard only "Von" and
  "Bis" stay on the line; its other filters and its display settings are behind
  "Filter" and "Darstellung", and the table's columns are chosen on the table. On a phone the filters and the
  display settings each open in a sheet ("Filter", "Darstellung"); the search stays
  on the line, and nothing is pinned to the screen.

**Views line** — The **Saved views** of a page side by side in their own line. One click
  or one of the **View shortcuts** shows a view. The views that do not fit are under an
  arrow with their number ("+2"), which also lists every view with "no view" ("Keine
  Ansicht"), the handle to move it, New, and Rename, Copy and Delete for the chosen view;
  the chosen view is always in the line. A view has a colour: automatic, or one the user
  picks from the tag colours by clicking its dot in that list. Beside the arrow are Save ("Speichern") and
  Restore ("Wiederherstellen"), greyed out while the page matches the chosen view (on a
  phone shown only when it differs). Switching away from a changed view asks first
  (**Switch question**).

**View shortcuts** (German "Schnellwechsel mit Alt+Shift+1–9") — Alt+Shift with a digit
  shows the view at that place of the order; the line and the list name the digit of each
  view (not on a phone). They do nothing while the focus is in a field, a list or a
  dialog; they do work in a table. A checkbox under the arrow of the **Views line**
  switches them off; the browser remembers that for all pages.

**Switch question** (German "Ungespeicherte Änderungen") — Before a switch that would leave
  unsaved changes to the chosen view, the page asks whether to save them, discard them or
  stay ("Speichern", "Verwerfen", "Abbrechen"). A view without changes switches at once.

**Undo of a view action** (German "Rückgängig") — Below the **Views line**, after Restore
  on the line, Save, Delete and a switch that replaced settings belonging to no view: it
  brings back what was there. Discard in the **Switch question** offers none. It stays until the next such action,
  a new view or until it is closed.

**Preset** — A **Saved view** of the Dashboard, which the application also calls
  "Ansicht": the filters
  (period or date range, activity types, tags, Grouping, the Compare mode with its
  Comparison range and the Dashboard layout), the sort of the overview table and the
  **Display settings**. It is managed like every saved view; choosing "no view" returns
  all of it to the defaults. A preset saved before it held more than filters applies those and leaves the
  rest as it is. A new account starts with the **Initial presets**.

**Display settings** (German "Darstellung") — How a page shows its data, as opposed to which data it shows: on the
  grid pages the columns and **Full width**, on the
  Dashboard the table columns (order, width, hidden, pinned), the charts with their metrics
  and chart types, and the table width. The browser remembers them and a saved view stores
  them; they are not part of the URL, so a shared link leaves the reader's own in place. They include the Dashboard comparison, each opens as a list, and a reset of
  the filters leaves them as they are.

**Initial presets** — The six Dashboard Presets, each with a Grouping that suits its period
  (42 days by day; YTD, first half and second half by week; full year by month; all data by
  year) that are copied into the Presets of every new account, named in
  the account's language. Afterwards they are ordinary Presets of that user: deleting or
  overwriting one changes nothing for other users, and a deleted one is not added again.
  Existing accounts received them once through a migration
  ([ADR-019](copilot/adr/ADR-019-initial-presets-seeded-per-user.md)).

**Connection** — The paged form of a list in the API (`edges`, `pageInfo`, cursors),
  following the Relay convention. Lists such as `bodyStats(first, after)` are
  connections; a page holds at most 200 entries. See
  [`ADR-007`](copilot/frontend/adr/ADR-007-domain-page-pattern.md).

**Days since service** — Calculated value of a maintenance cycle: days from
  the last service date to today (UTC), else from the purchase date of its
  bicycle or gadget, else unknown. See
  [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Deactivated** — State of a bicycle or gadget whose deactivation date is today
  or earlier. The Garage marks it with the date; the bicycle selection of a
  gadget calls it "out of service". See
  [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Distance since service** — Calculated value of a maintenance cycle: the
  kilometers of its bicycle or gadget (see Total distance) ridden after the
  day of the last service, or all of them without a service date. See
  [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**First-run setup** — The one-time creation of the first Administrator on an
  installation that has none. It is available while no Administrator exists, is
  protected by the setup token and ends for good once the Administrator exists.
  See [ADR-024](copilot/backend/adr/ADR-024-first-run-setup.md).

**Server not ready** — State of the login page when the server cannot answer
  whether the first-run setup is done. It shows a warning with a retry action
  and keeps the login form usable.

**Sign-in limit** — The rule that rejects further sign-ins for a while after
  repeated wrong passwords, counted per account and client address and per
  client address, never per account alone. Wrong setup tokens count towards the
  address limit.

**Setup token** — The random one-time secret that the API writes to its log at
  every start while no Administrator exists and that the first-run setup
  requires. It lives in memory only and stops working when the setup completes.

**Security event** — A sign-in, failed sign-in, sign-out, detected refresh token
  reuse, password change, first-run setup or Administrator action on a user
  account. The API logs each one once with the user ids involved and never with a
  password, token or unknown username. See
  [backend SAD](copilot/backend/SAD.md#logging-and-telemetry).

**Development user** — The Administrator account that the backend creates at
  startup in the Development environment. It is a local account for
  development and does not bypass authentication or owner-scoped access. See
  [ADR-009](copilot/adr/ADR-009-ownership-query-filters.md).

**Dialog** — A modal window layered over a page that collects input or asks for
  confirmation without leaving the page, for example the Body-Stats form
  dialog.

**Domain page** — A route-level view of one domain area (for example
  Body-Stats or the Garage) that lives in its own folder under
  `src/features/`, loads its
  data with one query, gives each component its own fragment and updates the
  store after changes instead of refetching. See
  [`ADR-007`](copilot/frontend/adr/ADR-007-domain-page-pattern.md).

**Effort** — How hard an activity felt to the user, from 1 (very easy) to 10
  (maximal); a rating scale.
  See
  [ADR-010](copilot/adr/ADR-010-activity-and-event-value-domains.md).

**Elapsed time** — The optional duration of an activity from its start to its
  end, stops included (`elapsedTime`, German *Gesamtzeit*). It is never shorter
  than the moving time (to the second); without a value it equals the moving
  time. It is shown as `h:mm:ss`. Totals and
  average speed use the moving time. See
  [`activity-management.md`](concept/activity-management.md#activity-fields).

**End-to-end test** — A test that drives the built application against its real
  backend and database in a browser. Each one follows a journey, a path a user
  takes such as the first-run setup. See
  [ADR-029](copilot/adr/ADR-029-playwright-end-to-end-tests.md).

**Entry** — A single Body-Stats record (one measurement on one date), called
  "measurement" in the UI. Users create and edit entries through a Dialog and
  delete them with the trash button at the end of a row, after confirming. See
  [`CONCEPT.md`](concept/CONCEPT.md).

**Showroom** — The view of the Garage for one bicycle or gadget
  (`/garage/showroom?equipment=<id>`): the item with its details on top, the other sections
  limited to what belongs to it. See
  [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Garage bike row** — The photo-led bike cards in the Garage's Bikes section,
  in one row that scrolls sideways. Each card identifies one bike and shows its
  total distance, maintenance state and mounted gadgets. See
  [`DESIGN-SYSTEM.md`](copilot/frontend/DESIGN-SYSTEM.md#garage-equipment).

**Gadget photo** — The optional, replaceable primary image of a gadget, with the
  same file types, limits and handling as a bicycle photo. It replaces the
  gadget icon on the tile, in the showroom and in the equipment preview card.
  See [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Gadget tile** — The compact card of one gadget in the Garage's Gadgets grid:
  its photo or gadget icon, name, model, the bikes it is mounted on and maintenance state. See
  [`DESIGN-SYSTEM.md`](copilot/frontend/DESIGN-SYSTEM.md#garage-equipment).

**Event** — A personal time-based record such as an accident, repair, injury,
  break or goal, with an Event type, a start date, an optional end date and an
  optional link to one piece of Equipment (a bicycle or a gadget). Deleting
  that equipment keeps the Event and clears the link; deactivating it changes
  nothing. See [`CONCEPT.md`](concept/CONCEPT.md).

**Event type** — A kind of Event that each user defines, with a name and a
  predefined colour for the chart markers; an Event may have none. The initial
  set has crash, injury, illness, repair, break, goal and other. See
  [ADR-027](copilot/adr/ADR-027-activity-types-as-user-records.md).

**Filter** — A selection that determines which data is displayed in a view.

**Fitness Metrics** — The training load metrics TSS, Fitness/CTL, Fatigue/ATL and
  Form/TSB. See [`CONCEPT.md`](concept/CONCEPT.md).

**Equipment** — A bicycle or a gadget, treated alike in the API and the app: the
  GraphQL interface `Equipment` carries brand, model, nickname, purchase and
  deactivation date, description, price, source, tags, total distance and
  maintenance cycles. Bicycles and gadgets keep separate tables. An Event can
  point to one piece of Equipment. See
  [`data-model.md`](concept/data-model.md) and
  [`ADR-023`](copilot/adr/ADR-023-equipment-as-shared-abstraction.md).

**Full screen view** (German "Vollbildansicht") — A data table (Dashboard, Activities,
  Body-Stats, Events) on the whole window: the navigation, the charts and the calendar switch are
  hidden, and a bar shows the page's name, a fold for the views and filters, and the way out
  (also Escape). The URL holds it (`fullscreen=1`), so a reload keeps it and the back button
  leaves it. It is neither remembered nor part of a saved view. See
  [`DESIGN-SYSTEM.md`](copilot/frontend/DESIGN-SYSTEM.md).

**Full width** (German "Volle Bildschirmbreite") — A per-page display choice that shows the data table (Activities, Events, Body-Stats) at the full screen width instead of the limited content width (`7xl`, 1280 px). Header, filters and charts keep the limited width. The user switches it with the button beside "Spalten" on the
  **View bar**, from 1280 px; the browser remembers it per page, and a Saved View also
  stores it. Views saved earlier leave the width as it is. See
  [`DESIGN-SYSTEM.md`](copilot/frontend/DESIGN-SYSTEM.md).

**Form** — A user interface for entering or editing data.

## G — L

**Gadget** — Additional equipment such as a bike computer, heart-rate monitor
  or sensor. See [`data-model.md`](concept/data-model.md).

**Garage** — The personal area for managing bicycles, gadgets and maintenance
  in one gallery: the Bikes, Gadgets and Maintenance sections, each with its own
  add and out-of-service actions. See [`CONCEPT.md`](concept/CONCEPT.md).

**Garage link** — The link to a bicycle or gadget in the Garage,
  `/garage/showroom?equipment=<id>`; with `&section=maintenance` it scrolls to the
  Maintenance section instead. The Garage opens the item in the
  Showroom; an unknown id shows the overview. In tables it sits in the
  equipment preview card (next entry).

**Equipment preview card** — The small card that opens when the name of a
  bicycle or gadget is clicked in the Activities or Events table: photo or
  placeholder, nickname (or brand and model) as a Garage link, brand and model,
  the type icon, and the next maintenance as a badge that links to the
  maintenance list. It loads its data only on the first open. Clicking
  elsewhere in the cell, Enter and F2 still open the cell editor.

**Gadget chip** — A gadget in the Activities table, shown like a tag as a chip
  whose name opens the equipment preview card. Chips that do not fit the cell collapse into a "+N"
  chip, a button that opens a popover listing the rest as chips.

**Global ID** — The opaque, type-aware identifier that the API returns as `id`
  for every entity. Clients never parse or build it. See
  [`ADR-006`](copilot/adr/ADR-006-relay-global-ids.md).

**GraphQL schema** — The typed set of queries and mutations the backend
  exposes. It is the API contract between frontend and backend. See
  [ADR-001](copilot/adr/ADR-001-graphql-api-contract.md).

**Help site** — The public, English wiki for users, with screenshots,
  published to GitHub Pages from `help/`. It is separate from the developer
  documentation in `docs/`. See [`help/README.md`](../help/README.md).

**Idempotency** — Repeated execution of the same synchronization operation does
  not create an additional domain record. See [`api-design.md`](concept/api-design.md).

**Installable app** — Athlify added to the home screen or desktop from the
  browser, where it opens in its own window. It is the same web application and
  still needs a connection (also called PWA). See
  [`CONFIGURATION.md`](CONFIGURATION.md#installable-app).

**Log service** — Garage action that sets the last service date of one
  maintenance cycle, picked in a popover (today unless changed, never in the
  future). No service history is kept. See
  [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Indoor** **(open)** — A ride that did not take place outdoors; "Indoor" is one
  of the activity types of the initial set, not a property of a type. How Wahoo
  rides are recognized as indoor is still open. See
  [`activity-management.md`](concept/activity-management.md).

**Initial set** — The activity types, Event types and tags a new account starts with, in
  its language. They are ordinary entries afterwards; "restore" adds the missing
  ones again. See [`CONCEPT.md`](concept/CONCEPT.md).

**Input** — The record a client sends to create or update one entity, named
  `<Entity>Input` in the GraphQL schema (for example `ActivityInput`). It holds
  only the fields a client may set: identity, owner, timestamps and calculated
  or provider-owned values are never part of it. Link lists such as `tagIds` are
  complete sets. See [`api-design.md`](concept/api-design.md).

**KPI tile** — A large, self-explaining value on a page: label, latest value
  with unit, change within the selected Period and the comparison period. A
  missing value is shown as a dash, never as zero.

## M — R

**Maintenance cycle** — A maintenance schedule of exactly one bicycle or
  gadget, with an interval in kilometers, in days or both. The Garage lists it
  in its Maintenance section with its status and progress. See
  [`data-model.md`](concept/data-model.md).

**Maintenance status** — Calculated state of a maintenance cycle: `OK`,
  `DUE_SOON` (90 % or more of an interval used), `DUE` (100 % or more),
  `UNKNOWN` (no interval can be evaluated) or `INACTIVE` (the bicycle or
  gadget is deactivated). The worse interval decides. See
  [ADR-016](copilot/adr/ADR-016-equipment-usage-calculated-by-backend.md).

**Time-and-distance bar** — The bar of a maintenance cycle in the Garage: one
  track with the limit at 80 %, a striped overdue zone after it, a time marker
  above and a distance marker below. Twice the limit or more sits at the end.
  See [`CONCEPT.md`](concept/CONCEPT.md#35-garage-bicycles-and-gadgets).

**Urgency order** — The order of the maintenance list: by maintenance status
  (`DUE`, `DUE_SOON`, `UNKNOWN`, `OK`, `INACTIVE`), then the more used interval
  first, then name. See [`api-design.md`](concept/api-design.md).

**Merge** — Combining at least two activities into one **merged activity**
  (source `Merged`) that is listed and counted instead of the **original
  activities**, which stay stored and hidden. An original belongs to at most
  one merge. The merged activity starts with the sums of the originals, can be
  edited like any activity, can be reset to the values calculated from its
  originals and is split to show the originals again. See
  [`activity-management.md`](concept/activity-management.md#merging-activities) and
  [ADR-020](copilot/adr/ADR-020-merged-activity-as-activity-row.md).

**Mood** — How the user felt during an activity, stored as an integer from 1
  (very bad) to 5 (very good); the labels and emoji belong to the frontend. See
  [ADR-026](copilot/adr/ADR-026-mood-and-wind-as-integers.md).

**Moving time** — The duration of an activity as entered or recorded without
  stops (`time`, shown as *Dauer* / *Duration*), always as `h:mm:ss`. See
  [`activity-management.md`](concept/activity-management.md#activity-fields).

**Note** — The one optional free-text field of a Body-Stats entry. The API stores
  it as the plain string field `comment`; there is no separate table or list.

**Owner / user context** — The user who owns a personal record and whose access
  must be checked. Another user's record behaves as if it did not exist. See
  [`security.md`](concept/security.md) and
  [ADR-009](copilot/adr/ADR-009-ownership-query-filters.md).

**Page** — The frame each view renders inside the App Layout: title, optional
  description and actions, and exactly one UI state body (loading, empty,
  error or ready). See [`SAD.md`](copilot/frontend/SAD.md#page-frame).

**Password hash** — The stored form of a password: a salted, deliberately
  slow, one-way value that records its own work factor. See
  [ADR-023](copilot/backend/adr/ADR-023-password-hashing.md).

  **Period** — A rolling Dashboard range resolved against today: the last 42 days, this
  year to date (YTD), the first half (1 January – 30 June), the second half
  (1 July – 31 December) or the full year (1 January – 31 December) of this year, or all
  data up to today. A
  Preset or a link names a Period; the filters offer no button for one, only the
  start and end of a Date range. The Dashboard shows the last 42 days by default.

**Date range** — An inclusive pair of local calendar dates (`from` and `to`)
  that defines the exact interval shown by the Body-Stats chart and KPI
    comparisons. Activities also use an inclusive date range in their URL-backed
    list filters. Either bound of a Date range can be a Relative date, which the
    Dashboard, Activities, Events and Body-Stats resolve to a calendar date each
    time they load their data; the URL keeps the expression. A bound of the time
    range fields cannot be typed or picked in the future; a view or a link that
    holds a later date, such as a full year, keeps it.
    On the Events page, as on the Dashboard, an Event is in the range when it
    overlaps it; an Event without an end date counts on its start date.

**Default time range** ("Von" `now-7d`) — Activities, Body-Stats and
  Events start with "Von" set to the **Relative date** `now-7d` and no "Bis".
  Choosing "no view" returns to it; resetting the filters returns to it too. Clearing "Von", or
  "Alle anzeigen" on a table that the filters leave empty, shows every entry; the
  URL then holds `from=`. The Dashboard starts with the last 42 days instead.

**Relative date** — A date given relative to now instead of a fixed day,
  written as `now`, optionally followed by an offset (`-` or `+`, a whole
  number and a unit) and a rounding (`/` and a unit), for example `now-3d`,
  `now-1M/M` or `now/w`. Units are `m` (minute), `h` (hour), `d` (day), `w`
  (week), `M` (month) and `y` (year); `/unit` rounds down to the start of that
  unit, and the week starts on Monday. It is resolved in the user's local time
  zone each time the data is queried, so a Saved view with `now-30d/d` always
  shows the last 30 days. Date fields and the date column filters of Activities,
  Events and Body-Stats switch between an absolute date (calendar) and a
  Relative date (text with a preview of today's date); an invalid expression
  shows an error and is not applied. The API only receives the resolved
  absolute dates.

  **Saved view** — A named Activities, Events or Body-Stats grid preset containing its
    filters, sort order and column layout; a Body-Stats view also holds the
    chart selection. It belongs to the signed-in user, is
    stored on the server and is available on every device. Names are 1–80
    characters and unique per page; a page keeps at most 100 Saved views. Its
    content is an opaque JSON payload that the frontend owns and versions
    ([ADR-018](copilot/adr/ADR-018-saved-views-as-opaque-jsonb.md)); a date filter
    stores a Relative date as the expression, not as the date it resolved to, so
    the view shows the new window when it is opened later. The user orders the views of a page;
    a new one goes to the end. A view can have a colour of its own, which a copy keeps.
    They are shown in the **Views line**, where New stores the
    current state under a name, Save writes the current filters and table layout into the
    chosen view, Rename keeps what it stores, Copy duplicates it with a "copy" suffix in
    the user language and Delete removes it. Save and Delete act at once and can be
    taken back (**Undo of a view action**); a switch asks first when the chosen view has
    unsaved changes (**Switch question**). Choosing "no view" resets all filters
    to their defaults (**Default time range**) and the table. The chosen view stays chosen while the page differs from it. Leaving
    the page loses nothing, because the current filters are remembered in the browser.

**Item form** — The dialog that adds an activity, Event or measurement, or
  shows and edits every value of an existing one (German **Details**). It opens
  from the add button and from a row's "Show details" action, and stores
  nothing until it is saved.

**Primary Navigation** — The header navigation between the personal areas
  Dashboard, Activities, Garage, Body-Stats and Events. On small screens it
  opens as a drawer. See [`SAD.md`](copilot/frontend/SAD.md#app-layout-and-routes).

**Resolver** — A backend operation that executes a GraphQL query or mutation.
  See [`api-design.md`](concept/api-design.md).

## S — Z

**Sample data** — Synthetic Activities, Body-Stats, Events and Garage equipment that the
  seed tool inserts for one user on demand, never at startup. It is not part of the
  **Initial presets** and not a **Development user**. Re-running skips areas that
  already have rows; clearing an area removes every row of that user in it. The profile
  `help` holds the season with a race that all pictures and examples of the help site show. See
  [Sample data](SEEDING.md) and [ADR-025](copilot/backend/adr/ADR-025-seed-command-line-tool.md).

**Seed tool** — The command line project `Athlify.Seed` (`seed`, `clear`, `status`)
  that manages **Sample data**. Run without a command (or with `tui`) it opens an
  interactive terminal screen (Terminal.Gui) that describes every area and uses the
  same operations and safety checks. A *named connection* is a database connection
  saved under a name in the untracked file `appsettings.json`. See
  [Sample data](SEEDING.md).

**Service worker** — A script the browser keeps for a site. Athlify's keeps
  the app shell and reports a new version; it stores nothing from the API. See
  [ADR-031](copilot/frontend/adr/ADR-031-installable-app-shell-without-offline-data.md).

**Soft delete** — Deletion by marking a record so it remains available for
  synchronization and traceability rules. See
  [`activity-management.md`](concept/activity-management.md).

**Source** — The origin of an activity (Wahoo, manual entry or merged),
  bicycle or gadget. The Garage names it on every bicycle and gadget. See
  [`activity-management.md`](concept/activity-management.md).

**Settings page** — The `/settings` view where the signed-in user edits their
  own first name, last name, account language and password in two independent
  forms. A password change signs the user out. See
  [`SAD.md`](copilot/frontend/SAD.md#app-layout-and-routes).

**Entity picker** — The popup that edits a cell of the Activities or Events
  table, or a field of the activity edit dialog or a Garage form, which points to the user's own
  entries: type and bicycle (one value or none), gadgets and tags (any number).
  The Events table also picks one piece of Equipment (a bicycle or a gadget)
  in the same picker. It searches as the user types and, for types
  and tags, creates a missing entry. The search covers the first 200 entries.

**Tag** — A label that a user defines once and can assign to activities,
  bicycles, gadgets and Events. Tag names are unique per user, ignoring case.
  New tags can be created in the Activities grid, in the bicycle and gadget
  forms and on the page "Tags and types", where they are also renamed, coloured
  and deleted. Lists are alphabetical. A tag has one of the predefined colours
  or, without a choice, an automatic one. See [`data-model.md`](concept/data-model.md).

**Toast / feedback** — Short-lived visible information about an action's
  success or failure.

**Chart type** — How the Dashboard chart draws a metric: bar, line or area.
  Every metric has a default (bars for distance, time, elevation gain and TSS;
  lines for speed, Fitness, Fatigue, Form and Body Metrics) and the user can pick
  another type per metric; the choice is remembered in the browser. See
  [`CONCEPT.md`](concept/CONCEPT.md).

**Legend** — The list below the Dashboard chart that names every visible
  series with its shape, colour and unit; clicking an entry hides the series.
  At least one series stays visible. See [`CONCEPT.md`](concept/CONCEPT.md).

**Single chart view** — The Dashboard chart that shows any selection of Track,
  Fitness and Body Metrics together, chosen with one multi-select per topic.
  The user can add further charts of the same kind (and remove them again) to
  keep a crowded chart readable or to separate topics; each chart has its own
  metrics, chart types and expanded state, and a new chart starts with a metric
  of a topic that no chart shows yet. **(open)** Trial of issue 134; the fallback
  is a multi-select per chart card.

**Total distance** — Calculated kilometers of a bicycle or gadget over the
  active activities that link to it. Nothing is inherited from mounted
  bicycles. See
  [ADR-030](copilot/adr/ADR-030-equipment-totals-from-linked-activities.md).

**Total time** — Calculated moving time of a bicycle or gadget over the
  active activities that link to it (`totalTime`, seconds). A merged activity
  counts once. See
  [ADR-030](copilot/adr/ADR-030-equipment-totals-from-linked-activities.md).

**Mounted on** — The link between a gadget and a bicycle. It is a template:
  choosing the bicycle on an activity adds its mounted gadgets to the form.
  It changes no total. See
  [ADR-030](copilot/adr/ADR-030-equipment-totals-from-linked-activities.md).

**Track Metrics** — Distance, time, elevation gain and speed. See
  [`CONCEPT.md`](concept/CONCEPT.md).

**Truncated-cell tooltip** — The tooltip that shows the full text of a data table cell
  once its column clips the text. A cell whose text fits has none. Touch devices
  open it with a long press.

**TSB / Form** — Training Stress Balance, describing the relationship between
  Fitness and Fatigue. Shown as "Form (TSB)" in English and German; its unit is TSB, for example
  "Form: -28 TSB". See [`CONCEPT.md`](concept/CONCEPT.md).

**Value axis** — A y-axis of the Dashboard chart. Series with the same unit
  share one axis, and Fitness, Fatigue and Form share one axis labelled
  "Fitness" so that their proportions stay true. TSS keeps its own axis because
  its sums are much larger; each other unit gets its own labelled axis, alternating left and
  right. In Compare mode a unit uses the same range in both panels.

**TSS** — Training Stress Score, a load value for an activity. Shown as
  "Training (TSS)" in the metric picker and with the unit TSS, for example "Training: 100 TSS". Imported rides
  take over Wahoo's value, and the user can enter, change or clear it (0 to
  10000) in the Activities table and the activity edit dialog; Athlify's own
  calculation is still open. See
  [`activity-management.md`](concept/activity-management.md).

**UI state** — The loading, empty, error or populated state of a view.

**User management** — The Administrator-only functions to list, create and
  edit user accounts (first name, last name, language, role), to set a new
  password for a user and to delete a user with all their data, through the
  `users`, `createUser`, `updateUser`, `resetUserPassword` and `deleteUser`
  GraphQL operations. It shows accounts only, never a
  user's personal records. The username cannot be changed after creation.
  See [`security.md`](concept/security.md).

**updateMe** — The self-service GraphQL mutation with which a signed-in user
  changes their own first name, last name, language and password. It has no
  user id, role or username input. A password change needs the current
  password and revokes all refresh tokens of the user. See
  [`security.md`](concept/security.md).

**User** — An authenticated account that can access and manage its own
  personal cycling data. See [`CONCEPT.md`](concept/CONCEPT.md).

**User Menu** — The header menu for Settings, the color mode and logout. See
  [`SAD.md`](copilot/frontend/SAD.md#app-layout-and-routes).

**Possible duplicate** — A Wahoo ride that looks like a manually entered
  activity and is reviewed before import: link, import as new, never import or
  decide later. See [`api-design.md`](concept/api-design.md#wahoo-connection).

**Skipped ride** — A Wahoo ride the user chose never to import. See
  [`data-model.md`](concept/data-model.md).

**Wahoo app credentials** — The client ID and client secret of the Wahoo
  application a user registers for themselves and enters on the Settings page.
  The secret is stored encrypted and never shown again. See
  [`ADR-022`](copilot/adr/ADR-022-wahoo-integration.md).

**Wahoo connection** — The link between a user's account and Wahoo,
  including the connection's tokens and the last synchronization time, status
  and error. A user has at most one. See [`data-model.md`](concept/data-model.md).

**Wahoo connection check** — A check the user starts in Settings to see
  whether the Wahoo connection still works. It reports the connection as
  working, ended (the connection is removed), missing the permission to read
  rides, or not verifiable while Wahoo is unavailable or rate limiting. See
  [`api-design.md`](concept/api-design.md).

**Wahoo synchronization** — Importing a user's cycling rides from Wahoo, once
  each, while preserving ownership, external identifiers and deletion rules. It
  replaces the earlier Strava plan, whose API now requires a paid subscription
  ([ADR-021](copilot/adr/ADR-021-wahoo-as-sync-provider.md)). See
  [`activity-management.md`](concept/activity-management.md).

**Wahoo workout ID** — Wahoo's identifier of a ride, stored on the imported or
  linked activity or on a skipped ride, never used as an Athlify ID. The
  Activities table shows it in the **Sync ID** (German **Sync-ID**) column. See
  [`data-model.md`](concept/data-model.md).

**Wind** — The wind conditions of an activity, stored as an integer from 1
  (calm) to 5 (stormy); the labels and emoji belong to the frontend. See
  [ADR-026](copilot/adr/ADR-026-mood-and-wind-as-integers.md).
