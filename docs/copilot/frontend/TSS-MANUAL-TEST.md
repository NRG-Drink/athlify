# TSS manual test (issue #202)

Checklist to confirm that TSS behaves as expected in the UI. Record the result of every case in the
`Result` column (`pass`, `fail` plus a note) and open a follow-up issue for every real defect.

## Prepare

1. Run `clear activities` to start from an empty activity list (optional; see [`SEEDING.md`](../../SEEDING.md)).
2. For a realistic data set, run `seed activities` first: about 80 % of the rows get a TSS. An area that already has rows is skipped, so this has to come before the TSS data.
3. Run `seed tss`: it inserts the scenario (`tss-scenario`) and the training story (`tss-story`) relative to today.

## Scenario data

Day 0 is today. Every activity lasts one hour and is a Road ride.

| Day | Activities | Daily TSS |
|---|---|---|
| -10 to -6 | one ride per day with TSS 100 | 100 |
| -5, -4 | rest | 0 |
| -3 | two rides with TSS 60 and 40 | 100 |
| -2 | one ride without TSS | none |
| -1 | merged activity of two rides with TSS 50 and 30 | 80 |
| 0 | none | 0 |

## Expected fitness

Computed with a Fitness (Chronic Training Load, CTL) time constant of 42 days, a Fatigue (Acute Training Load, ATL; German "Müdigkeit") time constant of 7 days and Form (Training Stress Balance, TSB) = Fitness - Fatigue, starting on day -10 with zero (see `src/frontend/athlify/src/lib/fitness.ts`).

| Day | Fitness (CTL) | Fatigue (ATL) | Form (TSB) |
|---|---|---|---|
| -10 | 2.4 | 14.3 | -11.9 |
| -9 | 4.7 | 26.5 | -21.8 |
| -8 | 7.0 | 37.0 | -30.1 |
| -7 | 9.2 | 46.0 | -36.8 |
| -6 | 11.4 | 53.7 | -42.4 |
| -5 | 11.1 | 46.1 | -35.0 |
| -4 | 10.8 | 39.5 | -28.7 |
| -3 | 12.9 | 48.1 | -35.2 |
| -2 | 12.6 | 41.2 | -28.6 |
| -1 | 14.2 | 46.8 | -32.5 |
| 0 | 13.9 | 40.1 | -26.2 |

## Training story

For long-range manual verification, prepare an equivalent 182-day dataset ending yesterday; no seed command is currently provided. The historical scenario consists of 12 base weeks (every fourth week easy), a 10-day hard block, a 10-day break, 5 restart weeks, 6 build weeks and a taper week. It also has a double day, a ride without TSS and a merged ride. Use the day grouping, then weeks and months, with a range of at least 180 days.

Expected values at the end of selected days ("days ago" counts back from today; yesterday is 1):

| Day | Days ago | Fitness (CTL) | Fatigue (ATL) | Form (TSB) |
|---|---|---|---|---|
| End of easy week 4 | 155 | 17.3 | 31.0 | -13.7 |
| End of base phase | 99 | 33.8 | 33.6 | 0.1 |
| Last day of the hard block | 89 | 51.7 | 100.9 | -49.2 |
| Last day of the break | 79 | 40.6 | 21.6 | 19.0 |
| End of restart phase | 43 | 37.3 | 36.3 | 1.0 |
| Before the taper week | 8 | 45.4 | 51.4 | -6.0 |
| Yesterday | 1 | 40.9 | 26.8 | 14.2 |

Expected shape:

- Fitness (CTL) climbs through the base phase with small dips in the easy weeks, peaks after the hard block, falls slowly during the break and then rises again.
- Fatigue (ATL) jumps far above Fitness during the hard block, falls fast in the break and drops in the taper week.
- Form (TSB) has its lowest point (-49.2) on the last day of the hard block and its highest (19.0) on the last day of the break.
- The double day (day 11 of the story) and the merged ride (day 46) add 25 and 70 to their days; the ride without TSS adds nothing.

## Cases

| # | Where | Check | Expected | Result |
|---|---|---|---|---|
| 1 | Activities table | Ride on day -3 | Two rows, TSS 60 and 40 | |
| 2 | Activities table | Ride on day -2 | TSS cell empty, not 0 | |
| 3 | Activities table | Merged activity on day -1 | TSS 80, the sum of its originals | |
| 4 | Dashboard, day grouping | TSS metric on day -3 | 100 (daily sum) | |
| 5 | Dashboard, day grouping | TSS metric on day -2 | No bar or value, not 0 | |
| 6 | Dashboard, week grouping | TSS metric of the week | Sum of the daily TSS inside the week | |
| 7 | Dashboard | Fitness, fatigue and form | Match the expected fitness table above | |
| 8 | Dashboard | Fitness on rest days -5, -4 | Fitness (CTL) and Fatigue (ATL) fall, Form (TSB) rises | |
| 9 | Dashboard | Filter without any TSS (for example a tag no scenario ride has) | TSS metric and fitness empty, no error | |
| 10 | Dashboard | Hover a bucket | Tooltip and table row show the same TSS | |
| 11 | Calendar | Week summary | TSS equals the week sum; fitness at the end of the week | |
| 12 | Calendar | Current week | Fitness at today | |
| 13 | Activity form | Edit the TSS of a ride and save | New value in table, dashboard and calendar | |
| 14 | Activity form | Clear the TSS and save | Empty, not 0 | |
| 15 | Merge | Reset a merged activity | TSS is the sum of the originals again | |
| 16 | Dashboard | Chart metric picker and legend | Entries read "Training (TSS)", "Fitness (CTL)", "Fatigue (ATL)" / "Müdigkeit (ATL)" and "Form (TSB)"; the tooltip shows the name with the abbreviation as unit, for example "Fitness: 12 CTL"; TSS is listed in the Fitness group (not in Track); a stored chart with the old Track TSS shows it in Fitness | |
| 17 | Dashboard | Chart with Training (TSS) and Fitness (CTL), Fatigue (ATL) and Form (TSB) | One shared y-axis labelled "Fitness"; Training (TSS) has its own axis labelled "TSS" | |
| 18 | Dashboard | Chart with Form (TSB) below zero | A visible line marks 0 on the "Fitness" axis; charts without negative values have no such line | |
| 19 | Dashboard and calendar | Colours | Fitness (CTL) blue, Fatigue (ATL) pink and Form (TSB) orange in the charts and in the calendar week summary, in light and dark mode | |
| 20 | Calendar | Week summary layout | The calendar week title (like the chart tooltip title, a little larger) comes first, then three bordered tiles without a background (Fitness, Fatigue, Form) with the values in the small KPI style and no abbreviation below, then the rows for time, distance, TSS and elevation gain | |
| 21 | Dashboard | Chart hover details | One row per series: colour swatch, name, right-aligned value in the small KPI style (negative with a minus sign, digits aligned) and the unit in muted text; a series without a value shows a muted "—" | |
| 22 | Language | German and English | Labels and number format follow the language; the Fatigue (ATL) label reads "Müdigkeit (ATL)" in German | |

## Result

Manual test of 6 December 2026 (issue #202) by the maintainer, with the seeds above: TSS, Fitness (CTL), Fatigue (ATL) and Form (TSB) are calculated and shown as expected. No defects were found, so no follow-up issues were needed. The cases were not ticked one by one, so the Result column stays empty.

## Findings

Record defects here with the follow-up issue number.

| Case | Finding | Issue |
|---|---|---|
