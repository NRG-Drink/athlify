# Athlify Frontend – Product Requirements Document

**Project**: Athlify
**Last Updated**: 2026-10-21
**Status**: Active

## Purpose

Athlify is a self-hosted web application for cyclists. It records personal cycling activities, imports data from Strava and makes training, body and equipment data easy to analyze.

The functional reference document is [`../../concept/CONCEPT.md`](../../concept/CONCEPT.md). This PRD summarizes the implementation-relevant scope for Copilot; it does not replace the concept.

## Target Users and Problem

The target audience is people who cycle recreationally or as a hobby. Strava provides activity records, but does not present the desired individual combination of activities, bicycles, gadgets, body data and Events in one view.

## Goals

- capture and manage personal cycling data centrally;
- synchronize Strava activities without creating duplicates;
- visualize trends clearly in the Dashboard;
- add and enrich activities manually afterward;
- document bicycles, gadgets, Body-Stats and Events in a personal context;
- deliver a limited scope that is realistic for a two-person student project.

## Features

The frontend provides domain functions through an understandable, responsive user interface. It is not an independent source of personal training data and does not calculate domain values differently from the backend.

### Must Have

- Registration, login and logout;
- manually record, view, edit and delete personal activities;
- filter and server-sort activities, save browser-local views, and manage the
  visible table layout;
- connect Strava and synchronize activities;
- Dashboard with:
  - Track Metrics: distance, time, elevation gain, TSS and speed;
  - Fitness Metrics: CTL/Fitness, ATL/Fatigue and TSB/Form;
  - Body Metrics: weight, body fat, muscle, water and bone percentage;
  - one or more charts (single chart view, charts can be added and removed) in
    which the user selects any of these metrics with one multi-select per
    topic, a chart type (bar, line or area) per metric, a legend and one value
    axis per unit, and a per-chart switch for marking Events in the plot;
  - activity distribution and timeline;
  - filters for period, tags, Indoor/Outdoor and bicycle;
  - Compare mode that shows a second range (same period last year, previous
    period) side by side with the same filters;
- manage bicycles in the Garage;
- assign personal data unambiguously to the logged-in user.
- provide an Administrator user-management view while preserving the
  Administrator's access to their own Dashboard and personal domain views;

### Should Have

- manage gadgets;
- manage Body-Stats across multiple measurement points;
- manage Events such as accidents, injuries, repairs, breaks and goals;
- display Activities in a table with direct cell editing and a calendar with weekly summary; add an activity immediately with valid minimum values and a localized default description, pinning the new row for inline completion;
- merge activities without losing the original activities;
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
- After an Activity is deleted, a later Strava sync must not unexpectedly make it active again.
- Changes and errors are reported clearly to the user.
- Navigation, forms and dialogs are usable with keyboard and screen reader.
- Every data-dependent view distinguishes loading, empty, error and populated states.
- After a mutation, affected views visibly update without presenting unconfirmed data as saved.

## Prioritization for Copilot

When requirements compete, first preserve data ownership and safe activity management, then Dashboard analysis, then Garage, Body-Stats and Events. Convenience features must not complicate an unfinished core function.

## Open domain decisions

- Which TSS values are permitted without power or heart-rate data?
- How is Indoor/Outdoor determined unambiguously from Strava?

Tags (managed per user), merge membership (exclusive) and the value domains of
mood, effort, wind and Event type are decided; see
[`data-model.md`](../../concept/data-model.md) and
[ADR-010](../adr/ADR-010-activity-and-event-value-domains.md).

## Constraints

- The frontend is an exploration app shell under `src/frontend/athlify/`.
  Body-Stats, the Activities list (with add, edit and delete), the
  Settings page (profile, language, password), Events (listing, creation,
  editing and deletion) and the Administrator-only user management use the
  backend; the Dashboard aggregates activities, Body-Stats and Events in the
  browser (first iteration: period, Indoor/Outdoor, tags, Grouping, three
  metric charts, overview table, Event markers); the Garage lists the
  user's bicycles with their total distance (read-only; editing bicycles,
  gadgets and maintenance are not built yet).
- The project remains limited to a realistic scope for a two-person student
  project.
- Personal data must remain isolated to the logged-in user.
