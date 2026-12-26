# Athlify Backend – Product Requirements Document

**Project**: Athlify
**Last Updated**: 2026-09-16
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

The backend provides the reliable data and domain-logic contract for the frontend. It is responsible for ownership checks, calculations, persistence, synchronization and consistent error responses.

### Must Have

- Login and logout (accounts are created by an Administrator; there is no self-registration);
- reject repeated failed sign-ins for a limited time and say when to try again;
- create the first Administrator once through a first-run setup that the setup
  token from the server log protects;
- manually record, view, edit and delete personal activities;
- connect Wahoo with their own app credentials, entered in Settings, and
  synchronize activities;
- Dashboard with:
  - Track Metrics: distance, time, elevation gain and speed;
  - Fitness Metrics: TSS, Fitness (Chronic Training Load, CTL), Fatigue (Acute Training Load, ATL; German "Müdigkeit") and Form (Training Stress Balance, TSB);
  - Body Metrics: weight, body fat, muscle, water and bone percentage;
  - charts, activity distribution and timeline;
  - filters for period, tags, activity types and bicycle;
- manage bicycles and gadgets in the Garage, with calculated distance and
  maintenance status and the number of due maintenance cycles; a bicycle may
  have one optional replaceable photo stored through authenticated HTTP, and
  so do gadgets;
- assign personal data unambiguously to the logged-in user;
- keep search engines and AI crawlers out: every response carries `X-Robots-Tag: noindex, nofollow, noarchive`, and only extension-less paths outside `/api` and `/graphql` receive the SPA shell.
- provide Administrator-only user-account management while preserving the
  Administrator's access to their own personal data and Dashboard;

### Should Have

- manage Body-Stats across multiple measurement points;
- manage Events such as accidents, injuries, repairs, breaks and goals, optionally linked to one bicycle or gadget;
- display Activities in a table with direct cell editing (TSS included, validated from 0 to 10000) and in a calendar with weekly summary; add an activity immediately with valid minimum values and a localized default description (an activity also has an optional name of up to 150 characters, shown in its own column and imported from the Wahoo workout name), pinning the new row for inline completion;
- store an optional elapsed time per activity, reject one shorter than the duration and calculate it for merges;
- merge activities without losing the original activities;
- keep activity types, Event types and tags per user: seed an initial set,
  create, change, delete them, store the colour of tags, activity types and Event types, count where they are used and remove only the links
  on delete;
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
- Dashboard filters apply consistently to metrics, charts, activity timeline and Events.
- Activities without data show a clear empty state instead of misleading zero values.
- Values that cannot be changed directly or are calculated automatically are clearly recognizable in the form.
- After an Activity is deleted, a later Wahoo sync must not unexpectedly make it active again.
- Changes and errors are reported clearly to the user.
- Every personal query and mutation enforces the user context server-side.
- Repeated synchronizations are idempotent and handle external references unambiguously.

## Prioritization for Copilot

When requirements compete, first preserve data ownership and safe activity management, then Dashboard analysis, then Garage, Body-Stats and Events. Convenience features must not complicate an unfinished core function.

## Open domain decisions

- Which TSS values are permitted without power or heart-rate data?
- How are Wahoo rides unambiguously recognized as indoor?

Tags and types (managed per user), merge membership (exclusive, hidden originals) and the value domains of
mood, effort and wind are decided; see
[`data-model.md`](../../concept/data-model.md) and
[ADR-010](../adr/ADR-010-activity-and-event-value-domains.md) and
[ADR-026](../adr/ADR-026-mood-and-wind-as-integers.md) (mood and wind are integers from 1 to 5).

## Constraints

- The backend implements owner-scoped GraphQL CRUD for Activities, merges,
  bicycles, gadgets, maintenance cycles, tags, Body-Stats and Events, plus
  authenticated sessions, bicycle and gadget photo HTTP endpoints and the Wahoo
  synchronization (not yet verified against Wahoo). There is no backend
  analytics module; the frontend computes the Dashboard.
- The project remains limited to a realistic scope for a two-person student
  project.
- Personal data must remain isolated to the logged-in user.
