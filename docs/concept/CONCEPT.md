# Athlify – Software Concept

**Web-based application for visualizing and analyzing cycling activities**

|               |                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------- |
| Project       | Athlify                                                                                        |
| Context       | CAS Frontend Engineering, OST – Eastern Switzerland University of Applied Sciences, Rapperswil |
| Document type | Functional software concept / big picture                                                      |
| Version       | 1.11                                                                                           |
| Date          | 16 December 2026                                                                               |
| Authors       | Beat Zimmermann & Marco Ebneter                                                                |

---

## Table of contents

1. [Management summary](#1-management-summary)
2. [Project overview](#2-project-overview)
3. [Functional project scope](#3-functional-project-scope)
4. [Roles and permissions](#4-roles-and-permissions)
5. [Use cases](#5-use-cases)
6. [User stories](#6-user-stories)
7. [Quality requirements](#7-quality-requirements)
8. [Wireframes](#8-wireframes)
9. [Roadmap](#9-roadmap)
10. [Risks and mitigation](#10-risks-and-mitigation)
11. [Detailed and technical documents](#11-detailed-and-technical-documents)
12. [Open questions](#12-open-questions)

---

## 1. Management summary

Athlify is a personal cycling analysis and management application for
recreational and hobby cyclists. It brings together rides imported from
Wahoo and activities entered manually, then presents them alongside training metrics,
bicycle and gadget information, Body-Stats and significant Events.

The central value is a coherent, user-owned view of cycling progress. A
Dashboard makes distance, time, elevation, training load, body development and
activity trends understandable through metrics, charts, filters and a
chronological timeline. Dedicated views support safe activity management,
Wahoo synchronization, Garage administration, Body-Stats and Events while
preserving traceability and personal-data boundaries.

Athlify is deliberately scoped for a two-person student project. The initial
product supports individual users and cycling only; it does not record
activities live and does not include social, group, subscription or payment
features. Reliability depends on explicit loading, empty and error states,
server-side ownership enforcement, idempotent synchronization and clear
handling of incomplete data.

This document is the functional source of truth for Athlify. Detailed
functional and technical specifications are maintained in the linked documents
under `docs/concept/`.

---

## 2. Project overview

### 2.1 Starting point

Cycling platforms provide a good basis for recording activities, but only limited options for an individually designed overview of training development, bicycles, gadgets, body data and notable events. Athlify supplements this information with a personal, visually appealing analysis.

### 2.2 Objectives

Athlify pursues the following objectives:

- Display cycling activities clearly and attractively.
- Import rides from Wahoo.
- Enter, edit and delete activities manually.
- Provide a Dashboard with meaningful metrics and charts.
- Manage bicycles and gadgets in a personal Garage.
- Record and track Body-Stats over multiple points in time.
- Document notable Events such as accidents, repairs or other incidents.
- Assign personal data unambiguously through a simple login.
- Deliver a reasonable and feasible scope for a two-person student project.

### 2.3 Target audience

The primary target audience is cyclists, especially people who cycle recreationally or as a hobby. The immediate user group for the student project is the development team and the academic assessors.

### 2.4 Boundaries

Athlify is a supplementary analysis and management tool, not a replacement for Strava, Wahoo or other training platforms. The application does not record activities live. Sports other than cycling are outside the initial project scope. Group, club and social features are not planned either.

---

## 3. Functional project scope

Dashboard, Activities, Body-Stats and Events share the same controls above the data. The saved views of the page have a line of their own, so that one click shows a view; Alt+Shift with a digit from 1 to 9 does the same and can be switched off. The user decides the order of the views and can give each one a colour, chosen from the same colours as tags; without a choice the colour is automatic, and choosing one neither saves nor drops unsaved changes. Views that do not fit in the line are in a list behind an arrow, where views are also created, moved, renamed, copied and deleted. A switch away from a view with unsaved changes asks whether to save or discard them. Saving and deleting can be undone, and so can discarding the changes without switching. Below the line, one line holds the filters that change which data is shown (the search, the start and end of the time range and, on the Dashboard, types and tags) with one reset, and then the display settings that only change how it is shown (for example comparison, grouping, layout and columns). On the Dashboard, and on a phone, the filters and the display settings each open from their own button (the Dashboard keeps the start and end of the time range on the line and chooses the table columns on the table), and nothing is pinned to the screen. These pages show no title of their own, so that the data starts directly under the navigation. Activities, Body-Stats and Events start with the last 7 days, so that the time range is never blank; clearing its start shows everything. A date of the time range cannot be chosen in the future.

### 3.1 Login and user account

The login page is the application's entry point. A user can log in with a
username and password. The initial Administrator account is created once
by the first-run setup (see UC-01a); the `Development` environment provisions
its own accounts. The Administrator has permission to manage users. The Administrator is also a full User and
opens the personal Dashboard like any other user after login. Accounts are created only by an Administrator.

- Login and logout. There is no self-registration: accounts are created by an Administrator.
- After repeated failed sign-ins, further attempts are rejected for a limited time and the login page says when to try again.
- Assign all personal data to the logged-in user.

### 3.2 Dashboard

The Dashboard is the central view after login. It shows an understandable summary of personal cycling data:

- **Track Metrics**: distance in kilometers, time in hours, elevation gain and speed in km/h.
- **Fitness Metrics**: TSS (Training Stress Score), Fitness (Chronic Training Load, CTL), Fatigue (Acute Training Load, ATL) and Form (Training Stress Balance, TSB). These values have no physical unit. The Dashboard shows the speaking name as description and the abbreviation as unit, for example "Fitness: 12 CTL", "Fatigue: 40 ATL" ("Müdigkeit" in German), "Form: -28 TSB" and "Training: 100 TSS". Metric pickers and table headers write the name with the abbreviation in brackets, such as "Fitness (CTL)".
- **Body Metrics**: weight, body-fat percentage, muscle percentage, water percentage and bone mass.
- Activity distribution by bicycle type.
- Distance development over time.
- Distance per bicycle.
- Activity calendar or timeline overview.
- Particularly relevant or recent activities.
- Events such as accidents or repairs at the appropriate point in time.

The three metric groups are displayed as visually distinct Dashboard areas. Charts should make trends over time easy to understand. The Dashboard can be filtered by the following criteria:

- Time range: a start and an end date that the user chooses freely. Rolling periods (last 42 days, year to date, first half, second half or full year of the current year, all data) come with saved views, not as buttons of the filter.
- Activity tags.
- Activity type, one or more of the user's own types.
- Bicycle used.

The filters apply to the displayed metrics, charts, activity trends and Events. The Dashboard should remain useful even when there is little or no data and should show a clear empty state.

The Dashboard groups its data by day, week, month or year and lists the grouped values in an overview table that matches the charts. Events are marked in every chart at their point in time so that users can relate changes in the data to them. Pointing at a bucket in a chart or a row in the overview table shows that bucket's values in every chart and highlights its row; in Compare mode the matching bucket of the other range is shown as well: the same calendar week, month, day or year for the same period last year, the bucket at the same position for the previous period; a bucket without a match (for example a partial first week or week 53) is shown alone. In Compare mode the two overview tables also scroll, sort and show or hide columns together. The first iteration filters by period, activity types and tags (the Body Metrics ignore the activity filters), saves filter sets as Presets that belong to the user, can be updated with the current filters or renamed and are available on every device (every new user starts with an initial set of Presets for the former quick periods, which the user may delete or overwrite without affecting other users) and calculates Fitness from the TSS of the activities; filtering by bicycle, the distribution charts and the calendar overview follow later.

In Compare mode the Dashboard shows two panels side by side: Range B, the comparison range, on the left and Range A, the selected period or date range, on the right. Range B is either the same period last year or the previous period of the same length, so both ranges cover the same number of days; a range without a start date has no comparison. Each panel shows the charts with the selected Track, Fitness and Body Metrics and their Events and the overview table for its own range. Both panels use the same grouping and the same activity type and tag filters, and matching charts share one value scale per unit so that the ranges are directly comparable. Each panel shows its own empty state when its range holds no data. Matching parts of the two panels always have the same height, so the charts stay side by side. On wide screens the panels use up to twice the normal content width, while the filters keep the normal width; on narrow screens the panels are stacked with Range B first. The Compare mode and Range B are part of the URL and are saved in Presets.

The Dashboard offers two layouts, chosen in the display settings: side by side (the default) and stacked. Side by side shows each range as a column as described above. Stacked shows each range as a row, with the overview table on the left and the chart stacked on the right, so a period reads along one line; Range A is the top row and Range B the row below it, and in Compare mode the table of each row is titled with the row's dates instead of "Aggregated data". The stacked layout is also available without Compare mode. A divider between table and charts sets the width of the table for every row at once and is remembered in the browser; when the table is collapsed, the charts take the whole row. On narrow screens the table is placed above the charts in each row. Hover highlighting, the shared value scales and the synced tables work the same in both layouts, and the chosen layout is part of the URL and is saved in Presets.

The user can keep a Dashboard as a saved view and return to it with one choice. Such a view (also called a preset) holds the filters, the grouping, the comparison and layout, the sort of the overview table, its columns, the charts and the table width; choosing no view returns all of them to their defaults. A link carries the filters, comparison, layout and sort, but not the columns, charts or table width, which stay as the reader has them. A new account starts with six such views, one per rolling period, which the user can change or delete.

### 3.3 Activity management

The Activities page provides complete management of cycling activities. It offers a table with direct cell editing and a calendar view with a weekly summary similar to TrainingPeaks. Activities can be imported from Wahoo, created manually, viewed, filtered by name, description, date range and activity attributes, sorted, edited, deleted and merged. The list supports saved views, which can be updated with the current filters and table layout or renamed, and temporarily pinning activities above the current results.

The Activities page contains a visible **Wahoo sync button**. The button starts synchronization directly from activity management. The last synchronization time and any error status are displayed alongside it.

An activity records when and how long the user rode, how far, the training load, how the ride felt, the equipment used and a name, description, type and tags. The fields and their ranges are listed in the [data model](data-model.md#activity-fields).

Some values are maintained or calculated automatically by the application and are marked with `*`. These values cannot be edited directly.

Activity types, Event types and tags belong to the user. A new account starts with an initial set (activity types road, mountain, gravel and indoor; Event types such as crash, repair and goal; tags such as commute, training and race) in its language. On the page "Tags and types", reached from Settings, the user creates, renames and deletes them and gives a tag, an activity type or an Event type one of the predefined colours,
in which tables and pickers show it; the lists are alphabetical and names are unique per user, ignoring case. Deleting an entry that is not used needs no confirmation. Deleting a used one asks first and says where it is used; only the links are removed, so activities and Events of a deleted type have no type. Missing entries of the initial set can be restored. Activities from other sports are not required. For imported Wahoo activities, locally maintained additional information may be edited. Deleted activities remain excluded from the active overview and must not reappear as active activities during a later synchronization.

Multiple activities can be merged into one activity, for example when a device was paused during a stop. The merged activity is listed and counted instead of the originals, can be edited like any activity and can be split again; the original activities stay stored and hidden. An activity belongs to at most one merge.

### 3.4 Wahoo synchronization

Users can connect their Athlify account to Wahoo, disconnect it again and
start synchronization manually from the Activities page or Settings. The
connection status, last synchronization time and any synchronization error
are visible to the user.

Each user connects with their own Wahoo application: they register it with
Wahoo and enter its client ID and secret on the Settings page, without any
change to or restart of the server. The secret is stored encrypted and is not
shown again ([ADR-022](../copilot/adr/ADR-022-wahoo-integration.md)). Connecting,
disconnecting and synchronization are implemented, but they have only been
tested against a local stand-in for Wahoo, not against Wahoo itself.

Synchronization imports the user's cycling rides that Wahoo offers, which are
rides recorded with Wahoo devices and apps. Moving time, elapsed time,
distance, elevation gain, average heart rate and TSS are taken over where Wahoo
supplies them. Bicycles and gadgets are not imported; an imported ride has no bicycle
until the user assigns one.

A ride is imported once and never changed by a later synchronization, so the
user's edits are kept. Rides that look like an already entered activity are
shown for review before anything is saved: the user links the ride to that
activity, imports it as a new one, never imports it or decides later. Linking
keeps the user's values and cannot be undone. A deleted or ignored ride is not
imported again. Internal Athlify IDs remain distinct from external Wahoo IDs.
Synchronization failures are reported clearly without presenting incomplete
data as successfully imported. Disconnecting keeps the imported rides.

#### Why Wahoo instead of Strava

Athlify first planned a Strava synchronization, because the Strava API was free
to use when the project started. Strava now requires a paid subscription to
create an API application
([Getting Started](https://developers.strava.com/docs/getting-started/),
checked on 5 December 2026). Athlify is a school project without a budget, so
the team switched to the Wahoo Cloud API, which is currently provided at no
charge ([agreement](https://eu.wahoofitness.com/wahoo-api-agreement)). The
price of the switch: access must be approved by Wahoo, only rides from Wahoo
are available and bicycles are not imported. See
[ADR-021](../copilot/adr/ADR-021-wahoo-as-sync-provider.md).

### 3.5 Garage: bicycles and gadgets

The Garage is the personal area for managing the user's bicycles and gadgets.
All Garage entries belong to the owning user and can be viewed, created,
updated and deleted from one responsive overview. It is a gallery of three
sections: Bikes, Gadgets and Maintenance. Each section has its own action to add
an entry and one to show what is out of service (deactivated bicycles and
gadgets, inactive maintenance intervals) instead of the current entries. The
maintenance list has a limited height, scrolls on its own and loads further
intervals at its end.

Selecting the name or data of a bicycle or gadget opens it for editing.
Selecting its picture switches the Garage into its **showroom**, which
has its own address, so links and the browser's back button work. The selected
item comes first, with its photo, names, distance, age since the purchase date,
maintenance state, tags, purchase date, price and description. From there
the user edits it (its photo included), takes it out of service or deletes it. The other sections show
only what belongs to the item: for a bicycle the gadgets mounted on it and the
maintenance intervals of both; for a gadget the bicycles it is mounted on and the
maintenance intervals of both. The intervals of the related equipment can be
hidden to see those of the selected item only. Mounting and unmounting work from either side, and a new interval
starts with the selected item.

**Bicycles** are entered manually. A bicycle contains:

- brand;
- model;
- nickname;
- purchase date;
- tag;
- description;
- deactivation date;
- price; and
- an optional primary photo; and
- separate maintenance-cycle records.

Each bicycle has at most one replaceable photo.
Before the upload the user crops it and can turn it in quarter turns, and can
repeat this: before saving on the chosen file, afterwards on the stored copy,
without what was cut off. In the
showroom and in the edit dialog, selecting the photo of a bicycle or gadget shows
it over the whole screen.
The photo is optional, so a bicycle without one remains fully usable. Saving a
bicycle and saving its photo are separate operations: if the photo cannot be
saved, the Garage keeps the saved bicycle and offers a photo-only retry.

Activities can be assigned to a bicycle so that its usage and mileage can be
analyzed on the Dashboard. Synchronization never creates or changes
bicycles.

The Garage has no filter. In the overview a bicycle shows its distance, most
urgent maintenance state, and the names of its mounted gadgets that are not
deactivated with their most urgent state.

**Gadgets** are additional equipment such as bike computers, heart-rate
monitors or sensors. A gadget contains the same equipment information:

- brand;
- model;
- nickname;
- purchase date;
- tag;
- description;
- deactivation date;
- price;
- an optional primary photo; and
- a separate maintenance-cycle record.

A gadget has at most one replaceable photo, with the same file types, size
limits, error messages and retry behavior as a bicycle photo. It is private to
its owner and is deleted with the gadget or the user's data. The gadget tile
shows it as a small thumbnail instead of the gadget icon, the showroom shows it
in the same photo panel as a bicycle, and the preview card of the Activities and
Events tables shows it too. Without a photo the gadget icon stays.

Gadgets can be assigned to activities and can be managed independently of
bicycles. Which gadgets are mounted on which bicycle is edited from either side:
in the gadget's form, in the bicycle's or in the showroom.

A gadget shows its most urgent maintenance state and all linked bicycles. The
Maintenance section lists the current cycles
in urgency order (due, due soon, unknown, OK; within a status the more used
interval first), each with one bar for the time and the distance limit and what
is left or exceeded of each; opening a cycle shows its last service or purchase
date, its due date and its description. Inactive cycles are shown by the
section's out-of-service action. "Log service" sets a cycle's last service
date (today unless changed, never in the future). It does not create
service-history records; the latest service date is part of the current cycle.

**Ridden distance and maintenance status.** The backend calculates these
values; they are not stored, and the Garage only displays them
([ADR-016](../copilot/adr/ADR-016-equipment-usage-calculated-by-backend.md)).

- The **total distance** of a bicycle is the sum of the distances of its
  active (not deleted) activities. A merged activity counts once, with its
  own distance and bicycle; its hidden originals do not count.
- The total distance of a gadget is the sum of the distances of the active
  activities that list the gadget. Nothing is inherited from the bicycles it
  is mounted on, and the purchase and deactivation dates do not limit what
  counts, so mounting, unmounting or moving a gadget changes no total
  ([ADR-030](../copilot/adr/ADR-030-equipment-totals-from-linked-activities.md)).
- The **total time** of a bicycle or gadget is the sum of the moving time of
  the same activities; a merged activity counts once. The Garage shows it next
  to the distance.
- **Mounting is a template.** Choosing a bicycle on an activity (in the
  activity dialog or by editing the cell in the table) adds the gadgets
  mounted on it to the activity, where the user can remove them before
  saving. Gadgets that are out of service, or were bought after the activity
  date, are not added. Changing or removing the bicycle removes the old
  bicycle's mounted gadgets and keeps the others; a gadget mounted on both
  bicycles stays. Saved activities change only when the user edits them.
- A maintenance cycle shows the **distance since service** (activities after
  the day of the last service, or all activities without one), the **days
  since service** (from the last service date, else from the purchase date,
  else unknown) and a **maintenance status**:
  - `OK`;
  - `DUE_SOON` from 90 % of an interval;
  - `DUE` from 100 %;
  - `UNKNOWN` when no interval can be evaluated;
  - `INACTIVE` when the bicycle or gadget is deactivated.

  When both intervals are set, the worse one decides.
- A last service date may be at most one day in the future, like activity
  dates.

**Due badge in the navigation.** The Garage entry of the Primary Navigation
shows how many of the user's maintenance cycles are `DUE`; `DUE_SOON` is not
counted, and the number matches the due cycles of the Garage. On small
screens the menu button shows it too, so it is visible without opening the
menu. Above 99 it reads "99+". Nothing is shown at zero or while the number is
unknown (loading or failed). It is updated after a change in the Garage and
otherwise at the next page change, also for changes caused by rides or by days
passing; there is no polling.

### 3.6 Body-Stats

The Body-Stats page lets users record and manage personal body data over time.
Each measurement contains:

- measurement date;
- weight;
- body-fat percentage;
- muscle percentage;
- water percentage;
- bone mass; and
- an optional note (one free-text field).

Body height is not recorded per measurement because it hardly changes.

Multiple dated measurements are retained so that body development and trends
remain visible on the Dashboard. Each Body-Stats entry can be viewed, updated
and deleted by its owner. Deleting asks for confirmation.

The Body-Stats page opens with a chart in a collapsible section (open or
closed is remembered in the browser). The chart looks and behaves like the
Dashboard chart: the user picks any number of measurements, at least one
stays selected, and all are drawn together in one diagram with the same
legend, tooltip, axes and colours; each measurement can be drawn as bars, a
line or an area. Measurements with different units get their own axes. The
chart draws exactly the measurements the history grid lists, so it follows the
grid's filters, and groups them by day, week, month or year depending on
the span, showing the mean of each period; the chart title names the grouping in use (for example "Chart (Week)"), an info popover explains it together with the rule (up to 30 days by hour, up to 90 days by day, up to 2 years by week, up to 10 years by month, longer by year; the user can choose another grouping for the chart, which the browser remembers and a saved view stores), and the history grid has a Period column that shows the period each
measurement belongs to. The selected measurements belong to
the account and follow the user to every browser. A link does not carry the
chart selection; links made earlier with a `metric` or `chartGrouping`
parameter still show that selection until the user chooses another. A saved
view also stores the chart selection (measurements and
chart types), so applying a view restores filters and chart together; views
saved earlier leave the chart as it is. The chart and the history grid are
linked like on the Dashboard: pointing at a period in the chart highlights the
grid rows of that period, and pointing at or focusing a row highlights its
period in the chart. Below the chart,
the history grid lists the measurements, shows how many match, and sorts and
filters on the server across all pages (newest first by default). Filters are
a note search, a date range, and column filters for date, each measurement and the note; the chosen filters
and order are kept in the URL, and a view (filters, order and column layout)
can be saved in the browser and applied again. Columns can be shown, hidden,
resized, moved and pinned. Values
and the note are edited directly in their cells; deleting asks for
confirmation. The button for a new measurement is the page's primary action in
the view bar; it opens a form that starts with the current time and the latest
known values and saves the measurement. A row's "Show details" action opens the
same form for an existing measurement. Body-Stats are private data and are available only
within the owning user's personal context. The final list of supported
measurements may be extended, but any additional values must remain consistent
with the Dashboard's Body Metrics.

### 3.7 Events

The Events page lets users document notable incidents and milestones in their
cycling history, such as accidents, injuries, repairs, longer breaks, personal
goals or other relevant events.

Each Event contains:

- name;
- type: one of the user's Event types, or none; its colour marks the Event
  in the Dashboard charts;
- description;
- tag;
- start date;
- an optional end date; and
- an optional link to one piece of equipment, a bicycle or a gadget, chosen in
  one picker (for example the bicycle that was repaired or the bike computer
  that crashed). Deleting the equipment keeps the Event and clears the link;
  deactivating it keeps the link.

Events can be created, viewed, updated and deleted by their owner; deleting
asks for confirmation and names the Event and its start date. A time range on
the Events page shows every Event that overlaps it, as on the Dashboard; an Event
without an end date counts on its start date. They remain
associated with the owning user's personal context and are shown in
chronological order on the Events page. Relevant Events are also included in
the Dashboard timeline so that users can interpret activity and training
development in context.

### 3.8 Settings and language

The Settings page lets users manage their personal account information and
application preferences. Users can update their first and last name, set or remove
a profile picture, change their preferred language and password, and manage their Wahoo connection, including
entering their Wahoo app credentials, connecting, disconnecting and reviewing
synchronization status. The preferred
language is stored in the account and applied whenever the user signs in. Changing
the password signs the user out on all devices. Administrators additionally
manage user accounts from the User Menu: they list, create and edit users (name,
language, role), set a new password for a user, who is then signed out on all
devices, and delete a user. Deleting removes the account and all of its data
permanently, after a confirmation; nobody can delete their own account.

A profile picture (avatar) is optional; without one the initials are shown. It is
cropped to a square, and optionally turned, before the upload, stored like the other photos, and visible
only to its user and to Administrators, who see it in the user list.

The central interfaces, navigation, feedback messages and domain views are
available in English and German. English is the default for the sign-in page and
new accounts. Changing the language applies consistently
across the application and does not alter the user's other personal data.

---

## 4. Roles and permissions

| Role          | Description                                                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| User          | Manages their own Activities, bicycles, gadgets, Body-Stats, Events and Dashboard data.                                                        |
| Administrator | Has all User permissions and can additionally manage user accounts and the local application. The initial Administrator account is created by the first-run setup. |

| Function                        | User | Administrator |
| ------------------------------- | :--: | :-----------: |
| Log in and out                  | Yes  |      Yes      |
| Create user accounts            |  No  |      Yes      |
| Manage own Activities           | Yes  |      Yes      |
| Connect and synchronize Wahoo   | Yes  |      Yes      |
| Manage own bicycles and gadgets | Yes  |      Yes      |
| Manage own Body-Stats           | Yes  |      Yes      |
| Manage own Events               | Yes  |      Yes      |
| View own Dashboard              | Yes  |      Yes      |
| Manage all users                |  No  |      Yes      |

Users may access only their own personal data. A public demo without a user account is not planned.

---

## 5. Use cases

### UC-01 Account creation by an Administrator

An Administrator creates a personal account for a person with the required details. The person can then log in. Self-registration is not offered.

### UC-01a First-run setup

On a new installation without any Administrator, the login page leads to a setup
page. The person who operates the installation enters the setup token from the
server log, the Administrator's name, a username and a password. The setup
creates the first Administrator exactly once; afterwards the page is gone and the
person logs in.

### UC-02 Login

A user with an account logs in and is taken directly to their personal Dashboard.

### UC-03 Display Dashboard

The Dashboard displays metrics, charts, activity trends and relevant Events for the logged-in user.

### UC-04 Connect and synchronize Wahoo

The user enters their Wahoo app credentials, connects their Wahoo account and starts synchronization. New cycling rides are imported into Athlify after likely duplicates are reviewed.

### UC-05 Enter activity manually

The user enters the date, type, distance, duration and other details. The activity then appears in the list and analyses.

### UC-06 Edit or delete activity

The user edits available fields directly in the activity table or deletes the entry from its row actions. The list and Dashboard are updated.

### UC-07 Manage Garage

The user creates, edits or deletes bicycles and gadgets in the Garage.

### UC-08 Manage Body-Stats

The user records, edits or deletes personal body measurements with a date.

### UC-09 Manage Event

The user enters the type, date, title, description and, optionally, the bicycle or gadget of an Event. The Event appears on the Events page and in the Dashboard's timeline context.

---

## 6. User stories

The user stories with priorities and acceptance criteria are in [`user_stories.md`](user_stories.md).

---

## 7. Quality requirements

| Category | Functional requirement |
|---|---|
| Understandability | The most important functions can be found and used without technical knowledge. |
| Clarity | Activities, equipment, Body-Stats and Events are clearly separated. |
| Visualization | Track Metrics, Fitness Metrics and Body Metrics are shown in a Dashboard chart (single chart view, trial of issue 134) in which the user selects any metrics from the three topics. The user can add further charts with their own metrics, for example when a chart is crowded or to keep topics apart, and remove them again; each chart can mark the Events of the range directly in the plot (on by default, switchable per chart; the tooltip names the Events of the hovered period); all charts share the hover marker and, in Compare mode, one value scale per unit. The user picks bar, line or area for each metric, with a default per metric. Each unit gets its own labelled value axis, and a legend names and toggles every series. |
| Filtering | The user can filter Dashboard data by period, tags, activity types and bicycle, and compare two ranges with the same filters. |
| Responsiveness | The application is practical to use on desktop, tablet and smartphone. On a phone the filters of the Dashboard and the list pages start folded, and their heading says which filters apply. |
| Installability | The application can be installed to the home screen or desktop and then opens in its own window. It offers a reload when a new version is available and says when the device is offline. It stores no personal data on the device and does not work offline. |
| Accessible operation | Contrast, keyboard operation and understandable labels are considered. |
| Privacy | Personal training, body and Event data remains assigned to the respective user. |
| Reliability | Input is not discarded without feedback. Failed actions are explained clearly. |
| Consistency | The same terms and interaction patterns are used in all areas. |
| Multilingual support | The central functions are available in German and English. |
| Explicit states | Data-dependent views distinguish loading, empty, error and populated states. |
| Ownership enforcement | Personal data access is restricted by the authenticated user context on the server side. |

---

## 8. Wireframes

The wireframes show the domain views of the application. They do not prescribe a technical implementation.

### 8.1 Login

```text
┌───────────────────────────┐
│           Athlify         │
│  Welcome to Athlify       │
│  ┌─────────────────────┐  │
│  │ Username            │  │
│  └─────────────────────┘  │
│  ┌─────────────────────┐  │
│  │ Password            │  │
│  └─────────────────────┘  │
│        [ Login ]           │
└───────────────────────────┘
```

### 8.2 Dashboard

```text
┌────────────────────────────────────────────────────┐
│ Athlify  Dashboard | Activities | Garage ▲3 | Stats │
│                         | Events                    │
│ (▲3: due maintenance cycles, hidden at zero)       │
├────────────────────────────────────────────────────┤
│ [View 1] [View 2] [View 3] [▾] [+]                 │
│ [Time range] [Filter] [Display]                    │
├────────────────────────────────────────────────────┤
│ TRACK METRICS                                      │
│ [Distance] [Time] [Elevation] [Speed]              │
├────────────────────────────────────────────────────┤
│ FITNESS METRICS                                    │
│ [TSS] [Fitness / CTL] [Fatigue / ATL] [Form / TSB] │
├────────────────────────────────────────────────────┤
│ BODY METRICS                                       │
│ [Weight] [Fat] [Muscle] [Water] [Bone]             │
├────────────────────────────────────────────────────┤
│ [Metric trends]              [Events / notices]     │
└────────────────────────────────────────────────────┘
```

### 8.3 Activities

```text
┌─────────────────────────────────────────────────────────┐
│ Activities   [Table | Calendar]    [Wahoo sync]  [+]    │
├─────────────────────────────────────────────────────────┤
│ Merge  Date       Type     Distance  Duration  Bicycle  │
│ [ ]    24.07.26   Road     42 km     1:15:00   Speedy   │
│ [ ]    22.07.26   Indoor    8 km     0:40:00   —        │
└─────────────────────────────────────────────────────────┘
```

### 8.4 Activity table editing

```text
┌──────────────────────────────────────────────────────────┐
│ [View][Time range][Filter][Display] [Table|Calendar] [+] │
├──────────────────────────────────────────────────────────┤
│ Date       Type      Duration   Distance   Bicycle  ...   │
│ 24.07.26   Road      1:15       42         Road bike ...  │
│ 22.07.26   Indoor    0:40        8         —        ...  │
└──────────────────────────────────────────────────────────┘
```

Users edit supported values directly in their cells. Add, and the "Show
details" action of a row, open a form with every editable value; nothing is
stored until it is saved. Calculated and system-managed fields are not editable. The
list loads further rows while the user scrolls.

### 8.5 Activity calendar

The calendar view is a separate page next to the Activities table, reachable through a Table | Calendar toggle that keeps the shared filters. It displays activities per day, by week, and summarizes time, distance, TSS, elevation gain, fitness, fatigue and form per week, under the active filters. Individual activities can be opened and edited directly from the calendar view. See [`activity-management.md`](activity-management.md).

### 8.6 Garage

```text
┌─────────────────────────────────────────────────────────────┐
│ Garage                                                      │
├────┬────────────────────────────────────────────────────────┤
│ +  │ ┌──────────────────┐ ┌──────────────────┐              │
│ ▣  │ │  Bicycle photo   │ │  Bicycle photo   │              │
│ B. │ │ Speedy      tags │ │ Trail            │              │
│    │ │ 1,240 km     Soon│ │ 580 km        OK │              │
│    │ └──────────────────┘ └──────────────────┘              │
├────┼────────────────────────────────────────────────────────┤
│ +  │ [◻ Computer  OK] [◻ Sensor  OK] [⌚ Chain  Due]         │
│ ▣1 │ [⌚ Light     OK]  (◻ = gadget photo, ⌚ = no photo)       │
│ G. │                                                        │
├────┼────────────────────────────────────────────────────────┤
│ +  │ Brake pads · Speedy    Soon        [Log service]  […]  │
│ ▣  │                                                        │
│ M. │                                                        │
└────┴────────────────────────────────────────────────────────┘
```

### 8.7 Body-Stats and Events

```text
┌──────────────────────────────┐  ┌──────────────────────────────┐
│ Body-Stats                   │  │ Events                       │
├──────────────────────────────┤  ├──────────────────────────────┤
│ [View][Time range][Filter][+]│  │ [View][Time range][Filter][+]│
├──────────────────────────────┤  ├──────────────────────────────┤
│ Date    Weight   Body fat    │  │ Date    Type       Title       │
│ 01.08.  75.4 kg  15.2 %     │  │ 15.07.  Accident   Fall        │
└──────────────────────────────┘  └──────────────────────────────┘
```

---

## 9. Roadmap

| Phase | Content |
|---|---|
| 1. Foundation | Login, navigation and basic user guidance |
| 2. Activities | Manual activities and activity-list management |
| 3. Wahoo | Connecting and synchronizing rides |
| 4. Dashboard | Metrics, charts and timeline analyses |
| 5. Garage | Manage bicycles, gadgets, their photos and maintenance |
| 6. Personal data | Integrate Body-Stats and Events |
| 7. Quality | Check usability, data ownership, multilingual support and error cases |

---

## 10. Risks and mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| Limited time due to the two-person team | Not all functions will be implemented completely. | Prioritize core functions and handle optional extensions afterward. |
| Wahoo refuses, charges for or restricts API access | Synchronization may be unavailable or incomplete. | Offer manual entry as an equivalent alternative and display errors clearly. |
| Unclear or incomplete data | Dashboard analyses may be inaccurate. | Validate input and handle missing values transparently. |
| Incorrect data ownership | Personal data could appear for the wrong user. | Check user ownership for every personal function. |
| Scope that is too complex | Core functions will not be finished on time. | Review scope regularly and prioritize Must-Have functions. |
| Sensitive Body-Stats or Events | Users could lose trust in the application. | Show data only in the personal area and respect privacy. |

---

## 11. Detailed and technical documents

The following documents contain detailed functional specifications and
technical implementation details. They are intentionally separated from this
functional concept:

- [Technology stack](technology-stack.md)
- [Architecture](architecture.md)
- [Data model](data-model.md)
- [Activity management](activity-management.md)
- [API design](api-design.md)
- [Security requirements](security.md)
- [Testing strategy and deployment](testing-deployment.md)

---

## 12. Open questions

| # | Question | Significance |
|---|---|---|
| 1 | Should body height be recorded once (for example as a profile setting) to derive values such as BMI? | Affects the level of detail on the Body-Stats page. |
| 2 | Should the language already be switchable on the login page? | UX decision for the entry point. |
| 3 | Which charts are mandatory for academic assessment? | Helps prioritize Dashboard functions. |
| 4 | How should TSS be calculated or represented when power or heart-rate data is missing? | Affects activity validation, analytics and transparency. |
| 5 | How are imported Wahoo rides reliably recognized as indoor? Wahoo workout types name indoor rides; this is not yet verified with real data. | Affects filters, activity type mapping and synchronization. |

Decided on 4 October 2026 (see [`data-model.md`](data-model.md)): tags are
managed per user and shared by Activities, Garage and Events; an activity
belongs to at most one merge (a merged activity is an activity of its own, [ADR-020](../copilot/adr/ADR-020-merged-activity-as-activity-row.md)); Events are not linked to individual activities
and are related to them by date in the Dashboard timeline.

Decided on 7 October 2026 (see
[ADR-010](../copilot/adr/ADR-010-activity-and-event-value-domains.md)):
mood has five levels from very bad to very good, effort ranges from 1 to 10
and wind from calm to stormy. Event types, first
fixed, belong to each user since 8 December 2026
([ADR-027](../copilot/adr/ADR-027-activity-types-as-user-records.md)). Personal data is stored in PostgreSQL with
versioned schema migrations
([ADR-011](../copilot/backend/adr/ADR-011-ef-core-migrations.md)).

Decided on 7 December 2026 (see
[ADR-027](../copilot/adr/ADR-027-activity-types-as-user-records.md)): activity types are managed
per user, like tags, and an activity may have no type. Indoor is an ordinary
type, and the Dashboard filters by any number of types.

Decided on 5 December 2026: an imported ride takes over the TSS value Wahoo
supplies and stays empty without one, because a ride is imported only once.

Decided on 8 December 2026: the user can enter, correct and clear the TSS of any
activity. A synchronization never overwrites an entered value, and Reset to
originals of a merged activity calculates it from the originals again.

Sign-in uses a username and password with short-lived access tokens and
rotating refresh tokens, and the application is self-hosted with Docker
Compose (see [security requirements](security.md) and
[testing and deployment](testing-deployment.md)).

---

*End of document – Functional software concept Athlify, version 1.11*
