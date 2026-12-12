# Submission triage (2026-12-12)

Result of [#206](https://github.com/NRG-Drink/athlify/issues/206): what has to
happen before submission, what is cheap and worth it, and what to leave. It is a
snapshot of `develop` at `31a1d57`. The issues carry the current status; this
file is not updated.

## Summary

- A fresh Docker Compose installation starts, runs its migrations and completes
  the first-run setup.
- No runtime error turned up in the browser checks.
- The largest gap is that the application is **not deployed**
  ([#251](https://github.com/NRG-Drink/athlify/issues/251)).
- Six new issues, mostly small: [#296](https://github.com/NRG-Drink/athlify/issues/296)
  to [#301](https://github.com/NRG-Drink/athlify/issues/301).

## How it was checked

Scripted browser checks ran at 375, 768 and 1280 px, in German, on a
disposable Docker Compose installation with data from the
[seed tool](../SEEDING.md). They covered the first-run setup, empty states,
every page, the main editing flows, a second user and dark mode. The
screenshots are in [`screenshots/`](screenshots/).

In addition: typecheck, lint, both test suites, the NuGet and npm vulnerability
checks, and a review of the backend changes since `2e1dc959` (migrations,
ownership checks, anonymous access).

### Not checked

- Wahoo beyond its unconnected state (no access to Wahoo).
- Real touch devices, screen readers and keyboard-only operation.
- The frontend code line by line; it was judged by its behavior.
- Behavior with several users working at the same time, and larger data sets
  than 720 activities.

## Criteria

| Field | Values |
|---|---|
| Impact | Grading line, core flow, data or security, cosmetic |
| Urgency | Before 31 December, before 24 January, after submission |
| Confidence | Reproduced, shown in code or docs |
| Effort | S: one area, no schema change. M: one feature across layers. L: migration, new infrastructure or cross-cutting |

**Urgent** breaks a core flow, loses or exposes data, or leaves a required
grading or proposal item unmet. A **quick win** is effort S, low risk and visible
to a user or grader. Everything else is **not recommended** before submission.

## Urgent

| Finding | Evidence | Impact | Urgency | Confidence | Effort | Issue |
|---|---|---|---|---|:---:|---|
| Not deployed; the grader also needs an account there | Grading schema (course slides, slide 8); publish workflow runs on `main` only | Grading line | 31 Dec | Shown in code | L | [#251](https://github.com/NRG-Drink/athlify/issues/251) |
| Unlimited failed sign-ins | 30 wrong passwords, then a successful sign-in | Data or security | With the deployment | Reproduced | S | [#296](https://github.com/NRG-Drink/athlify/issues/296) |
| Merge originals dialog broken on phones | [screenshot](screenshots/findings/merge-dialog-375.png) | Core flow, grading line | 31 Dec | Reproduced | S | [#297](https://github.com/NRG-Drink/athlify/issues/297) |

## Quick wins

| Finding | Evidence | Impact | Urgency | Confidence | Effort | Issue |
|---|---|---|---|---|:---:|---|
| New account sees "no matching activities" | [screenshot](screenshots/empty/activities.png) | Grading line (blank slate) | 31 Dec | Reproduced | S | [#298](https://github.com/NRG-Drink/athlify/issues/298) |
| Column picker spills out of its popup | [screenshot](screenshots/findings/column-picker-1280.png) | Grading line | 31 Dec | Reproduced | S | [#299](https://github.com/NRG-Drink/athlify/issues/299) |
| Clipped and overflowing controls on phone and tablet | [phone](screenshots/phone/body-stats.png), [tablet](screenshots/tablet/events.png) | Grading line | 31 Dec | Reproduced | S | [#300](https://github.com/NRG-Drink/athlify/issues/300) |
| Vulnerable package in the API | `dotnet list package --vulnerable` | Data or security | 31 Dec | Shown in code | S | [#301](https://github.com/NRG-Drink/athlify/issues/301) |
| Unchanged date saves on Enter | One update request without a change | Core flow | 24 Jan | Reproduced | S | [#289](https://github.com/NRG-Drink/athlify/issues/289) |
| Default-hidden columns are shown | [screenshot](screenshots/findings/column-defaults-375.png) | Grading line | 24 Jan | Reproduced | S | [#208](https://github.com/NRG-Drink/athlify/issues/208) |

## Not recommended before submission

| Finding | Why not |
|---|---|
| A type filter change sends the same request twice, also in the production build ([#267](https://github.com/NRG-Drink/athlify/issues/267)) | No visible error; the cause is not known, so the effort is at least M |
| The calendar shows three of seven days on a phone ([screenshot](screenshots/phone/calendar.png)) | The rest is reachable by scrolling; a phone layout is a design task of its own |
| No security headers such as a content security policy | No concrete attack found; a reverse proxy can add them |
| Upgrading drops old activity and Event types (migrations `PerUserActivityTypes`, `PerUserEventTypes`) | There is no production data yet. Later migrations must convert data |

## Grading schema

Course slides 7 to 10, in `docs/administration/Projekt_2.pdf`.

| Item | State |
|---|---|
| User management | Met: setup, administrator, second user, profile, password |
| Security | Met for roles and ownership (a second user reads nothing of the first); [#296](https://github.com/NRG-Drink/athlify/issues/296) open |
| Three feature modules | Activities, Garage and Dashboard work; usability points in the tables above |
| Client and server architecture, code quality | Not rated here |
| Responsive design | Partly: [#297](https://github.com/NRG-Drink/athlify/issues/297), [#300](https://github.com/NRG-Drink/athlify/issues/300) |
| Usability patterns (blank slate) | Present, except Activities: [#298](https://github.com/NRG-Drink/athlify/issues/298) |
| Unit tests | Met |
| Bonus: end-to-end tests | Open; planned as a separate pull request |
| README with installation and description | Met |
| Deployed solution | **Missing**: [#251](https://github.com/NRG-Drink/athlify/issues/251) |
| Runtime errors | None seen |

## Proposal

Items of `docs/administration/mail_submit-project.md` that are not simply done.

| Item | State |
|---|---|
| Synchronize trainings with Strava | Replaced by Wahoo, not verified against Wahoo. [ADR-021](../copilot/adr/ADR-021-wahoo-as-sync-provider.md) is still "Proposed"; the team decided on 2026-12-12 to send no confirmation request |
| Load bikes from Strava | **Not possible** with Wahoo, which provides no bikes |
| Optional: maintenance reminder | Met by the badge on the Garage tab |
| Optional: maintenance history | Open: [#200](https://github.com/NRG-Drink/athlify/issues/200) |
| Optional: multilanguage EN, DE, CH | EN and DE met; Swiss German open: [#266](https://github.com/NRG-Drink/athlify/issues/266) |
| Optional: PWA | Open: [#203](https://github.com/NRG-Drink/athlify/issues/203) |
| Optional: two-factor sign-in, guest user, report, data export | Not built, no issue |

All other items of the proposal are implemented.

## Issues closed by this triage

| Issue | Reason |
|---|---|
| #253 Mobile usability check | Done by these checks; findings are in #297 and #300 |
| #204 Evaluate Playwright | Done, see below |
| #233 Notification system | The proposed reminder exists as a badge |
| #124 Help popovers for fitness metrics | The chart's info popover explains fitness, fatigue and form |
| #132 Replace period buttons with presets | Presets exist next to the period buttons |
| #102 Refactor backend | Most points are done; the rest has no user or grading value now |
| #234 Maintenance domain folder and root query | Internal; no consumer for the query |
| #167, #127 Performance work | No measured problem: all data by day loads in about 2.7 s with 720 activities |
| #177 Configurable operational values | Not needed to run or grade the app |
| #174 WCAG 2.2 AA conformance | Too large before submission and not graded |
| #215 Mounting date for gadget links | Accepted limitation (ADR-016); needs a migration |
| #217 Sync ID column | Without a verified Wahoo connection it shows nothing real |
| #182 Events in the calendar | Events already show in the charts, as proposed |
| #190 Pin table columns | Convenience only |
| #273 Preset shortcut buttons | Convenience only |

Reopen any of them if the team disagrees.

## Playwright evaluation (#204)

Playwright suits end-to-end tests of this app.

- It ran in its official Docker image without installing a browser, against the
  Compose stack, and controlled window sizes, language and color scheme.
- Selecting by role and label works; the German texts come from the locale file.
- Friction: hidden checkbox inputs need a forced click, AG Grid renders only the
  visible rows and columns, and assertions right after a mutation read old values
  unless they wait for the text they expect.

Recommendation: keep a small suite (first-run setup, sign-in, activity editing,
ownership), outside Vitest's file pattern.

## Test results

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | Passed |
| Frontend tests | 1055 of 1055 passed |
| Backend tests | 580 of 580 passed |
| `npm audit` | No vulnerabilities |
| NuGet vulnerability warnings | [#301](https://github.com/NRG-Drink/athlify/issues/301) |
