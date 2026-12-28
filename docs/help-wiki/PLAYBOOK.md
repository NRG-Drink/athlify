# Help wiki playbook

How the user help in [`help/`](../../help/README.md) is structured, written and
kept true. It is the plan for issue
[#351](https://github.com/NRG-Drink/athlify/issues/351) and the reference for
everyone who writes a page, human or agent. The short version is
[`SUMMARY.md`](SUMMARY.md).

This document decides **what goes where and why**. Commands and deployment are
in the [help README](../../help/README.md); what a single page says is decided in
that page's plan.

## Contents

1. [What the help must achieve](#1-what-the-help-must-achieve)
2. [Readers](#2-readers)
3. [The idea: three levels of depth](#3-the-idea-three-levels-of-depth)
4. [Site map](#4-site-map)
5. [Page types](#5-page-types)
6. [Topics that several pages share](#6-topics-that-several-pages-share)
7. [What each page covers](#7-what-each-page-covers)
8. [Writing rules](#8-writing-rules)
9. [Screenshots](#9-screenshots)
10. [Finding the right page](#10-finding-the-right-page)
11. [Keeping it complete and true](#11-keeping-it-complete-and-true)
12. [Order of work](#12-order-of-work)
13. [Tooling and skills: review and suggestions](#13-tooling-and-skills-review-and-suggestions)
14. [Open decisions](#14-open-decisions)

## 1. What the help must achieve

1. **Overview in three minutes.** A newcomer knows what the five areas are for
   and what to do first.
2. **An answer in one minute.** Someone stuck in the app reaches the answer in at
   most two clicks or one search.
3. **Every feature is described exactly once.** Completeness comes from the
   number of pages, never from the length of one page.

When these conflict, 2 wins over 3, and 3 wins over 1.

Not part of the help: the full list of server settings (`docs/CONFIGURATION.md`),
building from source (README), how the app is built, training advice, and a manual for
Wahoo's own products.

## 2. Readers

The help serves the two [personas](../copilot/personas.md) and the host role:

- **Luca**, one of the developers, records with Wahoo, checks the phone right after
  a ride and studies weeks and years on the laptop. Luca stands for *what a rider
  wants*.
- **Noa** was invited by a friend and opens Athlify for the first time. Noa stands
  for *what a newcomer knows*.
- The **host** runs the server and usually looks after the accounts.

What they need depends on the moment, so pages are planned for reading situations:

| Situation | Who | Asks | Served by |
| --- | --- | --- | --- |
| **New here** | Noa, with an address and a password from a friend, in an app that starts in German | What is this, what do I do first? | Home, Getting started |
| **After the ride** | Luca, on the phone, one minute | Did my ride arrive, and what did it add? | On your phone |
| **Evening analysis** | Luca, on the laptop, half an hour | What changed compared with last year, and why? | Dashboard, Tables |
| **Stuck** | Anyone, annoyed | Why is this empty, wrong or gone? | Common questions, search |
| **Administrator** | Whoever looks after the accounts, usually the host | How do I add someone or reset a password? | Manage users |
| **Host** | The host, who may not know Athlify yet | How do I get it running, and keep it safe? | Host Athlify |

What the profiles mean for the help:

| Profile | Rule |
| --- | --- |
| Hates a "number graveyard" | A metric is explained by what it tells the reader first, by its formula last. |
| Understands trends "without studying sports science" | TSS, fitness, fatigue and form get their own section, in plain words and with an example. No other page assumes these terms. |
| Missing data must not look like zero | Each page says what an empty value or an empty screen means. |
| Phone and laptop moments | A page says where the phone differs. Steps are never written for the laptop only. |
| No feed, no marketing | No slogans, no "powerful", no congratulations. |
| Noa does not know the technical words | A term is explained or linked where it first appears. |
| Noa is afraid to break something | A warning stands before the step, and says what is lost and what stays. |

## 3. The idea: three levels of depth

The reader decides how deep to go. Each level is complete in itself and links
one level down.

| Level | Question | Form | Budget |
| --- | --- | --- | --- |
| **1 Overview** | What is this for? | Home, the tour, the Overview page of a section | One screen, up to 300 words |
| **2 Task or explanation** | How do I do it? What does it mean? | One page per goal | Up to 600 words, 7 steps per task |
| **3 Reference** | What exactly is …? | Tables: fields, columns, statuses, terms | No limit, but scannable |

Rules that keep the levels apart:

- **Answer first.** The first one to three sentences of a page answer its title.
- **Down, not sideways.** Level 1 names a feature in one sentence and links to
  it. It holds no steps.
- **Reference leaves the text.** A list of more than seven items becomes a table
  at the end of the page or a reference page.
- **Fold only the optional.** A `<details>` block may hold a rare case or a
  calculation. It never holds a step, a warning or anything about losing data.
- **Over budget means split**, not shorter sentences.

## 4. Site map

Sections follow the app's own navigation, because the reader arrives with the
app's words in mind. Shared topics and account topics come after the areas.

```text
Home                                    what Athlify is, five areas, "I want to …"
│
├─ Getting started
│  ├─ Sign in                           language, own password, find your way
│  ├─ A tour of Athlify                 one picture and three sentences per area
│  ├─ First steps                       from an empty account to a useful Dashboard
│  ├─ On your phone                     after a ride, menu, tables on a small screen
│  └─ Install Athlify                   as an app on phone or computer, offline, updates
├─ Connect your data
│  ├─ Overview                          what is imported and what is not
│  ├─ Connect Wahoo                     credentials, connect, check, disconnect
│  └─ Import your rides                 synchronize, duplicates, what to add afterwards
├─ Dashboard
│  ├─ Overview                          read the page from top to bottom
│  ├─ Choose period and filters
│  ├─ Charts and the overview table
│  └─ Compare two periods
├─ Activities
│  ├─ Overview                          table, calendar, where rides come from
│  ├─ Add and edit activities
│  ├─ Use the calendar
│  ├─ Merge activities
│  └─ Activity fields                   reference
├─ Garage
│  ├─ Overview                          gallery, showroom, status colours
│  ├─ Bikes and gadgets                 add, photo, mount, out of service, delete
│  ├─ Photos                            edit, replace, remove, what is kept
│  ├─ Maintenance                       intervals, status, log a service
│  └─ How distance is counted
├─ Body-Stats                           one page
├─ Events                               one page
├─ TSS, fitness and form                training values in plain words
│  ├─ Overview                          the four values and where to find them
│  ├─ TSS                               what it says, how to estimate it
│  ├─ Fitness, fatigue and form         CTL, ATL, TSB and what to use them for
│  └─ Example: a race                   half a year with all four values
├─ Tables, filters and views            the shared topics, see chapter 6
│  ├─ Overview                          what you can do with every table
│  ├─ Edit in the table
│  ├─ Find, filter and sort             includes relative dates
│  ├─ Columns and full screen
│  └─ Saved views
├─ Settings and account
│  ├─ Your account                      profile and picture, language, password, dark mode
│  ├─ Tags and types
│  └─ Manage users                      badge "Administrator"
├─ Terms                                reference, with the German names
├─ FAQ
└─ Host Athlify                         badge "Server"
   ├─ Install with Docker
   ├─ HTTPS and other devices
   ├─ Update and back up
   └─ Switch on Wahoo
```

42 pages. The sidebar stays calm because every section except the current one is
collapsed: a reader sees thirteen sections and, at most, five pages.

**Why Body-Stats and Events are single pages:** everything they share with
Activities is in "Tables, filters and views". What remains fits one page. They
become sections when they outgrow the budget.

**Host Athlify comes last**, because most readers never need it. It is part of the
help since others are meant to run their own server (decided on 23 December 2026).

**The first page of a section** is its Overview. Getting started, Settings and Host
Athlify are the exceptions: their first page is a task, so the sidebar names the task.

**The five areas appear in three places, with different jobs:** Home has cards to
choose from, Sign in ends with a list of the menu entries, and the tour explains.
Only the tour describes; the other two hold one line per area.

**Addresses:** folders are `getting-started`, `connect-your-data`, `dashboard`,
`activities`, `garage`, `body-stats`, `events`, `training`, `tables`, `settings`, `host`; single
pages `terms` and `faq`. A published address never changes without a redirect.

## 5. Page types

A page has exactly one type. Its plan names it.

### Overview

1. What the area is for, in one to three sentences.
2. One annotated screenshot of the whole screen.
3. **What you can do here**: a list of links, each with half a sentence.
4. **Good to know**: at most three facts that surprise newcomers. These are
   ordinary sentences, not notes.

### Task

1. What you achieve, and when you need it.
2. **Before you start**, only when something is required.
3. One heading per variant, each with numbered steps. A step is one action and,
   if it is not obvious, its result.
4. **What happens next**: effects elsewhere in the app, such as the Dashboard or
   the maintenance status.
5. **Common questions**.

### Explanation

1. The answer in everyday words.
2. An example with numbers.
3. How to read it in the app.
4. The exact calculation, in a `<details>` block.
5. **Common questions**.

### Reference

1. One sentence on what is listed.
2. Tables. Generated from the app's texts where possible
   ([chapter 6](#generated-reference-tables)).

"Common questions" holds one to four questions a reader really asks, phrased the
way they ask them, including the message the app shows. It is not a place for
leftovers.

## 6. Topics that several pages share

Activities, Body-Stats and Events are the same kind of table; the Dashboard has
a simpler one. Saved views, filters, date fields, charts and tags also appear in
several places. Explaining them on each page would triple the text and let the
copies drift apart. Only linking away would leave the reader of the Events page
without a clue.

**Rule: one home, one signpost, only the differences.**

1. **One home.** Each shared topic has one full explanation.
2. **One signpost.** Every page that uses the topic carries the same short
   shared block. It links straight to each page of the home, not only to its
   Overview, so a reader who came from a search is one step from the answer.
3. **Only the differences.** Below the signpost the page states what is special
   there, and nothing that is true everywhere. One repetition is allowed: a page
   about records has its own short steps for adding one, because that is what
   most readers came for.

| Shared topic | Home | Used by |
| --- | --- | --- |
| Editing cells, adding rows, keys | Tables › Edit in the table | Activities, Body-Stats, Events |
| Quick filter, column filters, sorting, relative dates | Tables › Find, filter and sort | Activities, Body-Stats, Events; dates also on the Dashboard |
| Choosing, moving and sizing columns, pinning columns, full width and full screen | Tables › Columns and full screen | Activities, Body-Stats, Events; columns also on the Dashboard |
| Saved views | Tables › Saved views | Activities, Body-Stats, Events, Dashboard |
| Chart types, legend, axes | Dashboard › Charts and the overview table | Body-Stats |
| Photos, editing, what is kept of a picture | Garage › Photos | Bikes and gadgets, Your account |
| Tags, activity types, event types | Settings › Tags and types | Activities, Garage, Events |
| TSS, fitness, fatigue, form | TSS, fitness and form | Calendar week summary, Activities |

### What differs between the tables

This matrix is for authors and is not published: six columns do not fit a phone,
and each difference would then be told twice. Every area page takes its own
column from here. Checked against the code on 23 December 2026; check it again
when [PR 363](https://github.com/NRG-Drink/athlify/pull/363) is merged.

| | Activities | Body-Stats | Events | Dashboard table | User management |
| --- | --- | --- | --- | --- | --- |
| Edit in the cell | Yes, except average speed | Yes, except period and ID | Yes, except ID | No | No, opens a dialog |
| New row | **Add activity** | **Add measurement** | **Add event** | – | **Add user** |
| Quick filter searches | Name, description | Note | Name, description | – | – |
| Column filters | Yes, except elapsed time | Yes, except period | Name, dates, type, tags, description. ID and equipment show a filter that has no effect ([chapter 14](#14-open-decisions)) | No | No |
| Not sortable | Name, type, description, elapsed time, bike, lowest and highest heart rate, gadgets, tags | Period | Tags, equipment | – | Everything |
| Choose columns | Yes | Yes | Yes | Yes | No |
| Pin rows | Yes | Yes | Yes | No | No |
| Saved views | Yes | Yes, with the chart | Yes | Presets | No |
| Asks before deleting | Yes | Yes | **No** | – | Yes |
| Only here | Merge, Wahoo, calendar | Linked chart | Equipment link | Linked charts | – |

### Three ways to share, and when to use which

| Need | Use | Limits |
| --- | --- | --- |
| The full explanation | A **link** to its home | The default |
| The signpost, or a warning needed in several places | A **shared block**: an MDX file in `help/src/partials/`, imported by the page, with the page's words passed in | At most five sentences, **no headings** |
| A label or a hint the app already has | A **generated text** from the app's own texts | English; labels also with the German name |

The limits come from a test build with the installed Starlight version, not from
taste. A heading inside a shared block is missing from "On this page", and the
link checker rejects links to it. The text of a shared block is also indexed on
every page that uses it, so a long one floods the search with equal results.

Example of the signpost, `help/src/partials/table-signpost.mdx`:

```mdx
The {props.rows} are listed in a table that works like every table in Athlify:
[change a value](/athlify/tables/edit/), [find and sort](/athlify/tables/find/),
[choose columns](/athlify/tables/columns/) or
[save the result as a view](/athlify/tables/saved-views/).
```

On the Events page: `<TableSignpost rows="events" />`.

### Generated reference tables

The app already explains each column in its header hint, stored as
`columnHints` in `en.json`. A small component renders those texts as a table, so
the help and the app cannot disagree and a new column appears without writing.
In the test build this produced the tables for Activities, Body-Stats, Events
and the Dashboard, and it stopped the build at a column without a label.

The hints say what a value *is*. What can be edited, sorted or filtered stays in
the matrix above.

## 7. What each page covers

Together these lists are the feature inventory. A feature that is missing here
is missing in the help. **Surprise** marks behaviour a reader would not expect;
it must be said plainly on that page, outside a `<details>` block.

### Home

- One sentence: Athlify keeps your rides, bikes, body values and events in one
  place, on your own server.
- Two ways in: **New here** (Getting started) and **I want to …**, eight links
  to the most wanted tasks: see whether a ride was imported, add a ride by hand,
  compare two years, understand fitness and form, log a service, save a view,
  merge split recordings, change the password.
- Cards for the sections.

### Getting started

| Page | Type | Covers |
| --- | --- | --- |
| Sign in | Task | Sign in, **then the language**, then the first password, the five areas. Exists in [PR 373](https://github.com/NRG-Drink/athlify/pull/373), which puts the language last. **Surprises:** the sign-in page is German, and so is a new account unless the administrator chose otherwise, so these steps give the German labels beside the English ones; after several failed attempts you have to wait; there is no reset by email. |
| A tour of Athlify | Overview | Per area one picture, three sentences and one link. Ends with First steps. |
| First steps | Task | From an empty account to the first ride on the Dashboard, on a phone and without Wahoo: add a bike, add a ride by hand with the form in the calendar, or connect Wahoo, open the Dashboard with **All data**. Types and tags, maintenance and weight come last as optional links. Labels are German first. **Surprises:** connect Wahoo before typing old rides, or both exist; the Dashboard starts with the last 42 days, so older rides seem to be missing. |
| On your phone | Task | Starts with "Did my ride arrive, and what did it add?": synchronize, find the ride, look at the Dashboard. Then adding or changing a ride with the form in the calendar, the menu button and its due badge, where the filters are, and which columns are hidden. **Surprise:** the table hides elevation gain, speed and bike on a small screen; how to show them. |
| Install Athlify | Task | Install from the user menu or the browser on Android, iOS and computer, the two shortcuts, what happens offline, the update message, removing it. **Surprises:** on iOS the installed app needs its own sign-in; no data is available offline; there are no notifications. |

### Connect your data

| Page | Type | Covers |
| --- | --- | --- |
| Overview | Overview | Rides from Wahoo devices and apps, or by hand. Which values come along. Not possible: other platforms, file import. No Wahoo button means the server is not set up for it: ask the administrator. **Surprises:** rides never arrive by themselves, you synchronize; imported rides have no bike; Wahoo does not share rides from other apps. |
| Connect Wahoo | Task | Why you need your own Wahoo app, the redirect address, client ID and secret, connect, check the connection, change or delete the credentials, disconnect. A table of the messages and what to do. |
| Import your rides | Task | Synchronize from Activities or Settings, the four choices for a possible duplicate, skipped rides, assigning bikes afterwards. **Surprises:** a very similar ride is already set to **Link** when the dialog opens, and linking and **Never import** cannot be undone, so check each one before confirming; new rides cannot be picked one by one, and the first time they are your whole Wahoo history; a ride is imported once and never updated; a deleted ride does not come back. |

The Wahoo import has only been tested against a stand-in. Until someone has used
it with Wahoo itself, both task pages say so in a note, and the steps on Wahoo's
site are described by goal, not by button.

### Dashboard

| Page | Type | Covers |
| --- | --- | --- |
| Overview | Overview | Filters, charts and table, and that all follow the chosen period. **Surprise:** the Dashboard cannot show the kilometres of one bike for a period; the Garage shows its total for all time. |
| Choose period and filters | Task | Initial views, own dates, how far you rode this month and this year, types, tags, grouping, layout, reset. Links to saved views and relative dates. **Surprises:** type and tag filters also change fitness, fatigue and form; they do not change body values and events. |
| Charts and the overview table | Task | Choosing metrics, bar, line or area, adding, removing and folding charts, legend, event markers, the linked highlight between chart and table, columns, table width. |
| Compare two periods | Task | Same period last year or previous period, range A and B, shared scales. **Surprise:** no comparison without a start date. |

### TSS, fitness and form

| Page | Type | Covers |
| --- | --- | --- |
| Overview | Overview | The question each value answers, and where they appear. **Surprises:** Athlify does not calculate TSS; the chart calls it **Training**. |
| TSS | Explanation | What it says about a ride, four example rides, what to use it for, estimating it without a power meter. **Surprise:** a ride without TSS adds nothing to fitness. |
| Fitness, fatigue and form | Explanation | What each says about you, what to use it for, a four-week example, the calculation. **Surprise:** with a type or tag filter the values describe only the matching rides. |
| Example: training for a race | Explanation | Half a year of the help data with charts and numbers: build up, a cold, hard weeks, rest, race. An example of reading the values, not a training plan. The numbers are checked by `HelpProfileTests` of the seed tool. |

### Activities

| Page | Type | Covers |
| --- | --- | --- |
| Overview | Overview | Table and calendar, sources, the table signpost, the empty list. |
| Add and edit activities | Task | **Add activity** and the add form, durations such as `1:30` or `1.5`, rating effort, mood and wind, choosing a bike and its gadgets, deleting. **Surprises:** the table starts with the last 7 days, so it and other filters can hide a new ride; choosing another bike adds its mounted gadgets and removes those of the old one. |
| Use the calendar | Task | Weeks, jump to a month, week summary, editing a card. **Surprises:** switching between table and calendar keeps the filters but not the dates; with a filter, fitness and form count only the matching rides. |
| Merge activities | Task | When to merge, tick and preview, original activities, add or unmerge, reset, split. **Surprises:** deleting a merged activity deletes its originals; adding or unmerging an original calculates the values again, like a reset, and **your own corrections to them are lost** (a caution before those steps); unmerging the second last original ends the merge; editing an original alone changes nothing in the merged activity. |
| Activity fields | Reference | Generated column table, valid ranges, what is calculated. |

### Garage

| Page | Type | Covers |
| --- | --- | --- |
| Overview | Overview | Bikes, gadgets, maintenance; picture opens the showroom, name opens the form; what the status words mean; the badge in the navigation. **Surprise:** a maintenance interval needs a bike or gadget first. |
| Bikes and gadgets | Task | Add and edit, photo rules and retry, mounting from both sides, take out of service or delete. Showroom figures: age, distance, moving time, price. The preview card in the tables. **Surprise:** out of service keeps everything; deleting takes the bike off all its rides and events, and removes its photo and intervals. |
| Photos | Task | The shared home for photos of bikes, gadgets and the profile: formats and limit, cropping, turning and the 4:3 lines, cropping again, the large view from showroom and form, replace and remove, who sees them. **Surprises:** the original is not kept and cannot be cropped again; location and camera data are removed. |
| Maintenance | Task | Interval by distance, by days or both, log a service, due and due soon, inactive intervals. **Surprises:** only the latest service is kept, there is no service history; rides on the day of the service do not count towards the next one. |
| How distance is counted | Explanation | Only rides that name the bike or gadget count. Example with a chain moved between two bikes. **Surprises:** mounting a gadget does not change earlier rides; there is no total per year. |

### Body-Stats, Events

| Page | Type | Covers |
| --- | --- | --- |
| Body-Stats | Task | Add a measurement, the chart and its grouping, the table signpost, generated columns. **Surprises:** the add form starts with the latest values; every value needs a number, so a simple scale leaves 0 % body fat in the chart. |
| Events | Task | What events are for, add an event, type and colour, period, link to a bike or gadget, where it shows on the Dashboard, the table signpost, generated columns. **Surprises:** the table is in the order of adding, not of dates. |

### Tables, filters and views

| Page | Type | Covers |
| --- | --- | --- |
| Overview | Overview | One picture with numbered parts: quick filter, column header, row, column choice, saved view. One sentence and a link for each. |
| Edit in the table (`edit`) | Task | Select, type, confirm; Enter, Tab, Shift+Tab, Escape; pickers and creating a tag in place; what is read-only; a rejected value. |
| Find, filter and sort (`find`) | Task | Quick filter, column filters, period, relative dates with five recipes, sorting, reset, "Why do I see nothing?" |
| Columns and full screen (`columns`) | Task | Show, move, size; pin a column; full width and full screen. |
| Saved views (`saved-views`) | Task | Create, copy, overwrite, reset, delete, "modified". A table of what is remembered where: account, browser, address, or only until you leave. **Surprise:** on the Dashboard a view also keeps the table and the charts. |

### Settings and account, Terms, FAQ

| Page | Type | Covers |
| --- | --- | --- |
| Your account | Task | Name, profile picture, language, password, dark mode, sign out. **Surprises:** a new password signs you out everywhere; you cannot delete your own account. |
| Tags and types | Task | Create, rename, colour, delete, restore the initial set. What happens to entries that used a deleted one. |
| Manage users | Task | Add, edit, role, reset a password, delete a user. **Surprises:** a new account is German unless you choose English; you know the password you set; deleting a user deletes all their data; you cannot open other people's rides from here. |
| Terms | Reference | Each term in one sentence, its German name in the app, a link to its page. |
| FAQ | – | Only questions that belong to no single page: privacy (including that an administrator can set your password and then sign in as you), supported sources, export, languages, who runs the server. Everything else links to a "Common questions" block. |

### Host Athlify

| Page | Type | Covers |
| --- | --- | --- |
| Install with Docker | Task | Two files, two secrets, start, setup token, first administrator, when it does not start. **Surprises:** the database password cannot simply be changed later; `down -v` deletes everything; the token changes with every start. |
| HTTPS and other devices | Task | Own domain with the second file, or an existing proxy. **Surprise:** plain HTTP signs you out on every reload. |
| Update and back up | Task | Backup, update, one version, restore, move. **Surprises:** an update changes the database, so going back needs the backup; a restore replaces everything. |
| Switch on Wahoo | Task | The encryption key. **Surprise:** a changed key disconnects everyone. |

The two compose files are in `help/public/`. The pages show and offer these same files,
so there is only one copy. Every command on these pages was run with the official image;
do that again before changing one.

## 8. Writing rules

Four pages set the style, approved on 23 December 2026. Read the one of the same
kind before writing a new page:

- several short tasks: [Sign in for the first time](../../help/src/content/docs/getting-started/index.mdx)
  and [Manage users](../../help/src/content/docs/settings/manage-users.mdx);
- an overview: [A tour of Athlify](../../help/src/content/docs/getting-started/tour.mdx);
- an area on a single page: [Events](../../help/src/content/docs/events.mdx).

- Address the reader as "you", in the present tense, in plain English for
  non-native readers. Aim at sentences below 20 words.
- **Labels exactly as in the app**, in bold: **Add activity**. Use the label
  component instead of typing them.
- **Words:** say *activity* for the entry in Athlify and *ride* for what you did
  on the road. Say *bike*, never *bicycle* or *vehicle*. Say *gadget*,
  *Body-Stats* and *event* as the app does.
- Explain an abbreviation on every page that uses it, in brackets, with a link:
  "fitness (CTL)".
- Say what will be lost **before** the step that loses it, in a caution note.
- At most two highlighted notes per page, kept for loss of data. A surprise is
  usually an ordinary sentence in the place where it matters.
- Name an icon button by its look and its label: "the pin icon (**Pin event**)".
- Say *select*, not *click* or *tap*. When the phone differs, add it in the same
  step: "On a phone, open the menu first."
- Never promise a future feature and never describe the reason for a limitation
  longer than one sentence.

## 9. Screenshots

- An image is there to help the reader **find or recognise** something. A step
  that says "Select **Save**" needs none.
- Overview pages show the whole screen; task pages show a part of it. One to
  three images per page, none on reference pages. The tour is the exception: one
  image per area and one of the phone.
- "On your phone" and the tour show phone images too.
- Images are generated, never taken by hand, and show only sample data. All of them
  come from one data set, the `help` profile of the [seed tool](../SEEDING.md): a
  season with a race as its goal. A page that needs other data extends this
  profile. It never gets a data set of its own, so all pages tell the same story.
- No text of the page may exist only in the image.

## 10. Finding the right page

- **Titles are goals or names from the app**, so search and sidebar match what
  the reader has in mind. Task titles start with a verb.
- **Descriptions** use the words a reader would search for, including those the
  app does not use: "weight", "service", "Strava".
- **From the app:** the Help entry in the user menu opens the home page in a new tab
  ([#359](https://github.com/NRG-Drink/athlify/issues/359)). It could later open the
  page that matches the current route.
- **Every page is linked** from its section's Overview, not only the sidebar.
- Previous and next links stay off; the pages are not a book.

Test the structure with these questions before the pages are written. Each must
be answered by the named page within two clicks from Home:

| Question | Page |
| --- | --- |
| Did my ride from today arrive? | On your phone, Import your rides |
| My ride is there but my bike shows no new kilometres. | Import your rides |
| How do I add my first ride without Wahoo? | First steps |
| How far did I ride this month and this year? | Choose period and filters |
| Did I ride more than last year at this time? | Compare two periods |
| What does "Form −28" mean? | Fitness, fatigue and form |
| I have no power meter. What do I enter as TSS? | TSS |
| How do I arrive fresh at my race? | Example: training for a race |
| My device was off during the coffee stop and I have two rides. | Merge activities |
| When is my chain due? | Maintenance |
| How do I always see just the last 30 days? | Find, filter and sort |
| Where did the ride go that I just added? | Add and edit activities |
| Is the filter I saved also on my phone? | Saved views |
| A friend wants an account. | Manage users |
| Can I have Athlify as an app? | Install Athlify |
| Why is everything in German? | Sign in |
| How far did I ride on this bike this year? | How distance is counted: not possible today |
| Why does my weight chart start at 1 kg? | Body-Stats |
| Why did the distance of my merged ride change back? | Merge activities |
| I chose **Never import** by mistake. | Import your rides |
| Can my administrator read my data? | FAQ |

## 11. Keeping it complete and true

**A page is done when**

- [ ] its plan is approved and names type, reader and goal;
- [ ] it was checked in the running app, not only in the code;
- [ ] it stays inside its budget, and the first sentences answer the title;
- [ ] shared topics are linked, not explained again;
- [ ] each surprise of [chapter 7](#7-what-each-page-covers) for this page is stated;
- [ ] it works at phone width, and every image has an alt text;
- [ ] someone who did not write it could follow the steps.

**When the app changes**, the pull request that changes a user-facing behaviour
also changes the help page, or says why not. The person who changed the button
knows it best on that day.

**The build finds what people forget:** a removed label and a broken link today;
[chapter 13](#13-tooling-and-skills-review-and-suggestions) lists the checks that
are still missing. It cannot see a changed behaviour behind the same label.

**This playbook changes** when a section, a page type or a sharing rule changes.
It does not repeat what a page says.

## 12. Order of work

[PR 363](https://github.com/NRG-Drink/athlify/pull/363) replaces the filter
panel, the saved-view buttons and the column button of all four data pages.
Pages about them written earlier would have to be written twice.

Two principles set the order: **breadth before depth**, so that a newcomer has a
usable help early, and **shared topics before the pages that point to them**.

| Wave | Content | Issue | Waits for |
| --- | --- | --- | --- |
| 0 | Merge the screenshot script, the skills and the tooling of [chapter 13](#in-place) | [#354](https://github.com/NRG-Drink/athlify/issues/354) | PR 373 |
| 1 | Home, Getting started with the tour, Connect Wahoo and Import your rides, because First steps leads there, and one Overview for each area, with Body-Stats and Events in a short form. **On your phone** follows after PR 363. | [#355](https://github.com/NRG-Drink/athlify/issues/355) | Wave 0 |
| 2 | Your account, Tags and types, Manage users | [#355](https://github.com/NRG-Drink/athlify/issues/355) | Wave 0 |
| 3 | Tables, filters and views | new | PR 363 |
| 4 | Dashboard, Activities | new, [#356](https://github.com/NRG-Drink/athlify/issues/356) | Wave 3 |
| 5 | Garage | [#357](https://github.com/NRG-Drink/athlify/issues/357) | Wave 1 |
| 6 | Body-Stats and Events in full, Terms, FAQ | [#358](https://github.com/NRG-Drink/athlify/issues/358) | Wave 3 |

The link from the app ([#359](https://github.com/NRG-Drink/athlify/issues/359))
can follow wave 1: from then on every area has a page. Wave 1 describes what an
area is for and names no filter or view controls, so PR 363 changes only its
images. A page that is not written yet stays out of the sidebar and is not
linked: "This page is being written" costs trust.

**State on 25 December 2026:** all 41 pages are written and describe the app after PR 363 and
[PR 385](https://github.com/NRG-Drink/athlify/pull/385), with screenshots taken from that state. The Photos page followed on 26 December 2026.

## 13. Tooling and skills: review and suggestions

Reviewed: the Starlight setup, and the screenshot script and the skills
`help-plan` and `help-page` from
[PR 373](https://github.com/NRG-Drink/athlify/pull/373).

**Overall:** the foundation fits. Planning a page before writing it, keeping the
plan as a decision record, and generating images from sample data are right and
stay. Missing was everything that only shows up with many pages: a common
structure, shared content, and checks that notice when the app moves on.

### In place

| Part | What it does now |
| --- | --- |
| `help-plan` | Starts from this playbook: the page's row in [chapter 7](#7-what-each-page-covers), its type, surprises, shared topics and reading situation. |
| `help-page` | Follows the skeleton and budget of the page type, takes labels from the app, links shared topics instead of explaining them again. "Common questions" only on task and explanation pages. |
| `code-review`, `AGENTS.md` | Ask for the help page and its row here when user-facing behaviour changes. |
| `<Ui k="…" />` | Prints a label of the app. The build stops at an unknown key or a missing placeholder value. `germanFirst` puts the German label in front; use it on the pages Noa reads first: Sign in, First steps and On your phone. |
| `<ShellTabs>` | Shows one task as a tab for Bash and one for PowerShell. Only for commands that differ; a command that is the same in both uses a `shell` block. |
| `<ServerFile name="…" />` | Shows a file from `help/public/`, which readers can also download. |
| `<ColumnReference area="…" />` | Lists the columns of a table, see [chapter 6](#generated-reference-tables). |
| Sidebar | Knows every section of [chapter 4](#4-site-map) and shows one as soon as it has a page. All but the current one are collapsed. |
| Help build | Also runs when the app's texts change, on pull requests and for publishing. |
| `help/src/partials/` | Shared blocks: `new-row.mdx` for an add button that saves at once, `wahoo-untested.mdx` for the note on the two Wahoo pages. |
| Screenshots | In `shots.ts`, `viewport: phone` takes an image at phone size `account: administrator` shows what only an administrator sees, and `signedOut` a first visit. |

### Still suggested

| Part | Suggestion | Priority |
| --- | --- | --- |
| `help-plan` | One plan session for a whole section: several short scripts, one approval. 34 separate rounds of questions are too many for two people. | Should |
| `help-plan` | Try the feature in the running app, not only in the code. Code shows what is possible, not what confuses. | Should |
| `help-page` | Lower the image limit from four to three and require a reason. | Should |
| `help-page` | A last check by a fresh agent that sees only the built page and one question from [chapter 10](#10-finding-the-right-page). The writer knows too much to notice a gap. | Should |
| `project-docs` | Name `help/` and this playbook as the home of user help. | Should |
| Route check | A front matter field `appRoutes` per page, and a script that compares it with `src/frontend/athlify/src/navigation/paths.ts`. A new route without a page fails. Exceptions: `/` and `/setup`. Add `paths.ts` to the path filter of `ci-cd.help-test.yml` with it. | Should |
| Numbered marks | An optional list of elements in `shots.ts` that get a number in the image, for the annotated overview pictures. | Should |
| Wahoo screens | The throwaway stack shows the credentials form, but nothing answers as Wahoo, so the connected state and the import dialog cannot be captured. Add a stand-in, or write these pages without those images. | Before wave 2 |
| Stable table images | Two runs of the same app can differ by one faint pixel row, the dotted line under the column headers. Keep the old file when no difference is visible. | Should |
| Readable images | A whole window shrinks to half its size in the text column. Let the reader enlarge an image, for example with `starlight-image-zoom`, or capture smaller parts. | Should |
| Unused images | Fail when an image is in no page. | Could |
| Redirects | Use Astro's `redirects` when a page moves. | When needed |

## 14. Open decisions

| # | Question | Recommendation |
| --- | --- | --- |
| 2 | How do people who use the app in German follow English labels? | German names on the Terms page and German labels first in Getting started now; German pages when there is a real reader. The label component could show both languages later without touching the pages. |
| 4 | The user stories and the frontend and backend PRD and README still exclude a public documentation website. | Reword: user help is in scope, a public project website is not. |
| 5 | Who tries the Wahoo import with a real account? | Needed before the caution note can go. |

### Better fixed than explained

The review of this playbook found places where the app, not the help, is the
problem. A page warns about them until they are fixed, then the sentence goes.

| In the app | Suggestion |
| --- | --- |
| The first measurement is saved as 1 kg and 0 %, and all five body values are mandatory | Let body values be empty. Showing missing data as a real value is what Luca dislikes most. |
| **Add activity** saves a ride of 0 km at once | Leave it out of the totals until it is filled in, or ask first. |
| Deleting an event does not ask | Ask, as everywhere else. |
| The Events table opens in the order of adding | Newest first, like the other tables. The [concept](../concept/CONCEPT.md#37-events) says chronological. |
| Adding or unmerging an original drops corrections to the merged activity | Warn before it happens, as the reset does. |
| The Events table offers filters for ID and equipment, which the query ignores | Remove or implement them. Found by reading the code, not tried in the app. |
| No distance per bike and period | Add the bike filter to the Dashboard. The concept describes it as "follows later". |
| A new account is preset to German, and the sign-in page has no language choice | Already an open question in the [concept](../concept/CONCEPT.md#12-open-questions). |
