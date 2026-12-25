# Athlify Frontend – Product Requirements Document

**Project**: Athlify
**Last Updated**: 2026-10-21
**Status**: Active

## Purpose

Athlify is a self-hosted web application for cyclists. It records personal cycling activities, imports rides from Wahoo and makes training, body and equipment data easy to analyze.

The functional reference document is [`../../concept/CONCEPT.md`](../../concept/CONCEPT.md). This PRD summarizes the implementation-relevant scope for Copilot; it does not replace the concept.

## Target Users and Problem

The target audience is people who cycle recreationally or as a hobby. Training platforms provide activity records, but does not present the desired individual combination of activities, bicycles, gadgets, body data and Events in one view.

## Goals

- capture and manage personal cycling data centrally;
- synchronize Wahoo rides without creating duplicates;
- visualize trends clearly in the Dashboard;
- add and enrich activities manually afterward;
- document bicycles, gadgets, Body-Stats and Events in a personal context;
- deliver a limited scope that is realistic for a two-person student project.

## Features

The frontend provides domain functions through an understandable, responsive user interface. It is not an independent source of personal training data and does not calculate domain values differently from the backend.

### Must Have

- Login and logout (accounts are created by an Administrator; there is no self-registration);
- after too many failed sign-ins, say when to try again;
- a first-run setup page that creates the first Administrator on a new
  installation;
- manually record, view, edit and delete personal activities;
- stay out of search engines and AI crawlers: `robots.txt` disallows everything, the page asks not to be indexed and its description follows the UI language;
- filter and server-sort activities, save views per user, and manage the
  visible table layout;
- connect Wahoo with their own app credentials, entered in Settings, and
  synchronize activities;
- Dashboard with:
  - Track Metrics: distance, time, elevation gain and speed;
  - Fitness Metrics: TSS, Fitness (Chronic Training Load, CTL), Fatigue (Acute Training Load, ATL; German "Müdigkeit") and Form (Training Stress Balance, TSB);
  - Body Metrics: weight, body fat, muscle, water and bone percentage;
  - one or more charts (single chart view, charts can be added and removed) in
    which the user selects any of these metrics with one multi-select per
    topic, a chart type (bar, line or area) per metric, a legend and one value
    axis per unit, and a per-chart switch for marking Events in the plot;
  - activity distribution and timeline;
  - filters for period, tags, activity types and bicycle;
  - Compare mode that shows a second range (same period last year, previous
    period) side by side with the same filters;
- manage bicycles and gadgets in the Garage, including one optional replaceable
  photo per bicycle or gadget;
- manage their own activity types, Event types and tags (initial set, create,
  rename, delete with a confirmation that says where a used one is used) and
  give tags, activity types and Event types a predefined colour, shown as
  a coloured chip in tables and pickers;
- record bicycles and gadgets completely (brand, model, nickname, purchase and
  deactivation date, price, description and tags, creating new tags in place),
  see invalid input under its field and learn what a delete removes;
- see the Garage as a gallery of three sections (Bikes, Gadgets, Maintenance),
  each with its own Add and Out-of-service actions: bike cards with distance,
  status and mounted gadgets (the showroom adds the moving time), and compact gadget tiles with their bikes and
  status;
- edit a bicycle or gadget by selecting its data; select its picture, or follow its name in the Activities or Events
  table (`/garage/showroom?equipment=<id>`), to see it in the showroom: its details and
  actions on top, the mounted gadgets or bicycles and the maintenance below (that
  of the related equipment can be hidden), with mounting from either side and back to the gallery at the same scroll position;
- manage gadgets and maintenance cycles in the Garage, with current
  server-calculated maintenance status: one list in urgency order in a pane of
  limited height that scrolls on its own and loads more at its end, one bar per cycle for its time and distance limit, dates and
  description in the opened row, service logging from a calendar popover and no
  service-history records;
- see on every page how many maintenance cycles are due, as a badge on the
  Garage entry and, on small screens, on the menu button;
- assign personal data unambiguously to the logged-in user.
- provide an Administrator user-management view while preserving the
  Administrator's access to their own Dashboard and personal domain views;

### Should Have

- manage Body-Stats across multiple measurement points;
- manage Events such as accidents, injuries, repairs, breaks and goals;
- show the saved views of Dashboard, Activities, Body-Stats and Events on their own line under the header, so that one click or Alt+Shift with a digit (1–9) switches, and let the user order them and give each a colour from the tag colours; a view gives back filters, sort, columns and charts, a switch that would lose unsaved changes asks first, and Save, Discard and Delete can be taken back; keep filters and display settings on the line below, on a phone behind buttons and never pinned, so that the data starts near the top; start Activities, Body-Stats and Events on the last 7 days and offer no future date for the time range;
- pin the columns of the Dashboard, Activities, Body-Stats and Events tables left or right from the column menu (not on phones), without ever leaving the table with nothing to scroll; the Activities table offers the Wahoo workout ID as a Sync ID column, hidden by default, read-only, sortable and filterable;
- display Activities in a table with direct cell editing (TSS included; type, bicycle, gadgets and tags through a searchable, keyboard-operable picker that creates missing types and tags) and, on a separate page with a Table | Calendar toggle, a calendar with day buckets and a weekly summary under the same filters (cards open an edit dialog grouped into named sections, usable by keyboard and on a phone); rate effort, mood and wind on one kind of scale that shows number, emoji and text and can be sorted and filtered; add an activity, or show and edit every value of a row, in the same form as the calendar, which stores nothing until it is saved, with the same kind of form for Events and Body-Stats (an activity also has an optional name of up to 150 characters, shown in its own column and imported from the Wahoo workout name);
- record an optional elapsed time (stops included, not shorter than the duration) in a table column hidden by default and in the calendar edit dialog; the merge preview shows it;
- merge activities without losing the original activities: tick at least two rows in the Activities table to create one editable merged activity; its originals are hidden by the server, and a dialog with an editable table of the originals extends, reduces, resets or splits the merge; the merge column is filterable and hideable; deleting it warns that the originals are deleted too;
- German and English for central interfaces.

### Could Have

- additional convenience functions if they do not endanger the core scope.

## Non-Goals

- no live activity recording;
- no support for other sports in the initial scope;
- no group, club or social functions;
- no public project or documentation website;
- no demo mode without a user account;
- no subscription or payment function.

## Success Metrics and Acceptance Criteria

- A user sees and edits only their own personal data.
- A synchronized record is not created twice during repeated synchronization.
- Dashboard filters apply consistently to metrics, charts, activity timeline and Events, in both ranges of the Compare mode.
- Activities without data show a clear empty state instead of misleading zero values.
- Values that cannot be changed directly or are calculated automatically are clearly recognizable in the form.
- After an Activity is deleted, a later Wahoo sync must not unexpectedly make it active again.
- Changes and errors are reported clearly to the user.
- Navigation, forms and dialogs are usable with keyboard and screen reader.
- Editable table cells can be filled in with the keyboard alone: Enter or Tab confirms and moves to the next editable cell, Shift+Tab goes back, Escape cancels and returns the focus to the cell, and the focus is never trapped in an editor.
- Every data-dependent view distinguishes loading, empty, error and populated states.
- After a mutation, affected views visibly update without presenting unconfirmed data as saved.
- A bicycle or gadget remains saved if only its photo upload fails; the photo can be
  retried without repeating the equipment mutation.

## Prioritization for Copilot

When requirements compete, first preserve data ownership and safe activity management, then Dashboard analysis, then Garage, Body-Stats and Events. Convenience features must not complicate an unfinished core function.

## Open domain decisions

- Which TSS values are permitted without power or heart-rate data?
- How are Wahoo rides unambiguously recognized as indoor?

Tags and types (managed per user), merge membership (exclusive) and the value domains of
mood, effort and wind are decided; see
[`data-model.md`](../../concept/data-model.md) and
[ADR-010](../adr/ADR-010-activity-and-event-value-domains.md) and
[ADR-026](../adr/ADR-026-mood-and-wind-as-integers.md) (mood and wind are integers from 1 to 5).

## Constraints

- The frontend is under `src/frontend/athlify/`. The Garage presents bicycles,
  gadgets and maintenance together; it saves bicycle and gadget metadata through
  GraphQL and optional primary photos through authenticated HTTP.
- The project remains limited to a realistic scope for a two-person student
  project.
- Personal data must remain isolated to the logged-in user.
