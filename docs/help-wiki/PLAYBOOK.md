# Help wiki playbook

What the user help in [`help/`](../../help/README.md) contains and where each
topic goes. How a page reads and looks is in the
[style guide](STYLE-GUIDE.md).

## Contents

1. [Why someone opens the help](#why-someone-opens-the-help)
2. [Structure](#structure)
3. [Where a topic goes](#where-a-topic-goes)
4. [Adding a feature](#adding-a-feature)
5. [Page inventory](#page-inventory)
6. [Keeping it true](#keeping-it-true)
7. [Open points](#open-points)

Not part of the help: the list of server settings
([`CONFIGURATION.md`](../CONFIGURATION.md)), building from source, how the app is
built, training advice and a manual for Wahoo's products.

## Why someone opens the help

The readers are the [personas](../copilot/personas.md) Luca (rides, wants one
fact fast) and Noa (invited, new, phone), the Host role, and Sam, a
curious visitor deciding whether to install Athlify. Sam is an assumption.

| The reader wants to | Way in |
| --- | --- |
| Discover what the app does | What Athlify can do |
| Get started | Getting started |
| Understand a view | The view's overview |
| Do a task without knowing the view | "I want to …" on the home page, search |
| Fix a problem | Troubleshooting |
| Understand a value or a rule | How it works |
| Understand whether the training works | How it works, TSS, Fitness and form (one page) |
| Know what a step destroys | The task page, before the step |
| Check a limit (Strava, privacy) | What Athlify can do, FAQ |

The help has **one structure and several ways in**.

## Structure

```text
Home
Getting started      What Athlify can do · Sign in · First steps · Install Athlify
THE APP              in the order of the app's menu
  Dashboard          Overview · Period and filters · Read the table · Compare
  Activities         Overview · Add and edit · Import rides · Calendar · Merge
  Garage             Overview · Bikes and gadgets · Maintenance
  Body-Stats         Overview · Measurements · Chart
  Events             Overview · Add and edit · On the Dashboard
  Settings           Overview · Your account · Connect Wahoo · Tags and types
  User management    one page, Administrator
SHARED CONTROLS      Tables · Find and filter · Saved views · Charts · Photos
HOW IT WORKS         Wahoo sync · Distance
  TSS, Fitness and form  one page: idea · TSS · fitness, fatigue, form · race
HELP                 Troubleshooting · FAQ · Terms
RUN A SERVER         Install · HTTPS · Switch on Wahoo · Update and back up
```

The sidebar is set in [`astro.config.mjs`](../../help/astro.config.mjs). Each
section is a folder of `help/src/content/docs/`, so a new page in a folder
appears by itself; single-page views are listed by hand; the order comes from `sidebar.order`. A published address never changes
without an entry in `redirects`.

## Where a topic goes

Ask in this order and take the first yes.

1. **Does it belong to one view?** It goes to that view's section.
2. **Can the reader point at it on the screen in several views?** It is a
   **shared control**.
3. **Is it a rule that would stay true if the screen were redesigned**, used by
   several views or longer than a paragraph? It goes to **How it works**. Values
   that judge the training (TSS, fitness, fatigue, form) go to the page
   **TSS, Fitness and form**.
4. Otherwise it stays on the page whose goal it serves.

A rule that matters at the moment of a step (what deleting destroys) is stated
on the task page even when How it works also covers it.

**Linking:** a view's overview ends with `Uses:` links to the shared controls it
has. A How it works page is linked where the question comes up.

## Adding a feature

1. A new menu entry goes under **The app**: one file for a one-page view, or a
   folder with `index.mdx` once it has several pages. Add it to the sidebar in
   `astro.config.mjs`; pages inside a folder then appear by themselves.
2. A new function gets a heading or a page by the four questions above.
3. Add one line to **What Athlify can do** and to the view's overview. Remove it
   from "What it can't do" there.
4. Add the "I want to …" link on the home page only when it is one of the most
   wanted tasks.
5. Search the whole help for the limit the feature removes ("no export", "not
   in an app store") and update every hit, FAQ and home page included.
6. Add its row to the [inventory](#page-inventory) and its picture to
   `shots.ts`.

| Coming feature | Where it would go |
| --- | --- |
| Start page with widgets | The app, new section |
| CSV import and export | A shared control, `controls/export`, linked in each view's `Uses:`; if only one view gets it, that view's section |
| Notifications | A shared control, or a view if it gets a menu entry |

## Page inventory

Together these rows are the feature inventory. **Surprise** is behaviour a reader
would not expect; the page states it outside `<details>`.

| Page | Type | Covers and surprises |
| --- | --- | --- |
| Home | – | Ways in: get started, discover, "I want to …", something is wrong. |
| What Athlify can do | Overview | One line per function of the app, and its limits. |
| Sign in | Task | Sign in, language, own password. Surprises: waiting after failed attempts; no reset by email. |
| First steps | Task | Empty account to first ride on the Dashboard. Surprises: connect Wahoo before typing old rides; the Dashboard starts with 42 days. |
| Install Athlify | Task | User menu or browser, offline, updates, removing. Surprises: no data offline; no notifications; on iOS a new sign-in. |
| Dashboard | Overview | Totals, periods, comparison. Limit: no distance per bike and period. |
| Period and filters | Task | Views, dates, grouping, types, tags, layout. Surprise: filters also change fitness, fatigue and form, not body values and events. |
| Read the table | Task | Rows, sorting, columns, column reference. Limit: no editing. |
| Compare two periods | Task | Last year or previous period. Surprise: needs a start date. |
| Activities | Overview | Table, calendar, sources. Surprise: table starts with 7 days. |
| Add and edit | Task | Form, duration, gadgets, ratings, delete, field reference. Surprise: the gadgets follow the bike. |
| Import rides | Task | Synchronize, duplicates, bike. Surprises: **Link** preselected; **Link** and **Never import** cannot be undone; a ride is imported once. |
| Calendar | Task | Weeks, month, summary. Surprises: dates do not carry over; filters change fitness and form. |
| Merge | Task | Merge, originals, split. Surprises: deleting deletes originals; adding or removing one **loses corrections**. |
| Garage | Overview | Bikes, gadgets, maintenance, status words, badge. |
| Bikes and gadgets | Task | Add, showroom, mount, out of service, delete. Surprise: deleting removes it from all rides and events. |
| Maintenance | Task | Interval, due, log a service. Surprises: only the latest service is kept; rides on the service day do not count. |
| Body-Stats | Overview | Diary and trend. Limit: no import. |
| Measurements | Task | Add, change, delete, columns. Surprise: every value needs a number. |
| Read the chart | Task | Grouping and values. |
| Events | Overview | What to record and where it shows. Limit: no reminders. |
| Add and edit events | Task | Add, delete, columns. Surprise: listed in the order added. |
| Events on the Dashboard | Task | Marks in the charts. |
| Settings | Overview | What is set where. |
| Your account | Task | Name, language, picture, password, dark mode, sign out. Surprises: a new password signs you out everywhere; you cannot delete your account. |
| Connect Wahoo | Task | Own Wahoo app, connect, check, disconnect, messages. |
| Tags and types | Task | Create, rename, colour, delete, restore. |
| User management | One page | Add, change, reset, delete. Surprise: deleting removes all their data. |
| Tables | Task | Change cells, keys, rows, columns, full screen. |
| Find and filter | Task | Search, dates, relative dates, column filters, sorting, reset. |
| Saved views | Task | Create, use, change, what is remembered where. |
| Charts | Task | Values, kinds, several charts, events, reading. |
| Photos | Task | Choose, crop, edit, large view, remove, who sees them. Surprise: the original is not kept. |
| Wahoo sync | Explanation | One way, on demand, what comes along, duplicates. |
| Distance | Explanation | Only rides that name the bike or gadget count. |
| TSS, Fitness and form | Explanation | The idea, TSS and estimating, CTL, ATL and TSB, a season. Surprises: Athlify does not calculate TSS; values start at zero. Race numbers checked by `HelpProfileTests`. |
| Troubleshooting | Help | What the reader sees, linked to the answer. |
| FAQ | Help | Questions that belong to no single page. |
| Terms | Reference | Each term with its German name. |
| Install · HTTPS · Switch on Wahoo · Update and back up | Task | Surprises: the database password cannot simply change; `down -v` deletes everything; plain HTTP signs you out; a changed key disconnects everyone; an update changes the database. |

Until someone has used the Wahoo connection with Wahoo itself, both Wahoo task
pages carry a note saying so.

## Keeping it true

- A pull request that changes user-facing behaviour changes the help page, or
  says why not.
- The build fails on a missing app label, a broken link or anchor and a missing
  image. It cannot see changed behaviour behind the same label.
- Run `pwsh scripts/screenshots.ps1` after the app's look changed and look at
  what changed.
- The commands on the server pages were run with the official image; run them
  again before changing one. The compose files in `help/public/` are the single
  copy.

## Open points

| Point | State |
| --- | --- |
| Phone page | None: the app does not fit small screens well yet, so the help does not push phone use. Install Athlify only says how to install. |
| German pages | English only; German names are on Terms. |
| Open the current view's help from the app | The app's Help link opens the home page. |
| A check that every app route has a page | Not built. |
