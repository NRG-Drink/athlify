# Athlify – Activity Management Technical Details

Technical detail documentation for the functional concept in
[`CONCEPT.md`](CONCEPT.md).

The operations are described in
[`api-design.md`](api-design.md#activities-and-merges). Wahoo synchronization
has only been tested against a local stand-in.

## Views and functions

- List/table view. The list shows the date and start time, name, type, description,
  duration, distance, bicycle, elevation gain, average speed and TSS; on wide
  screens it also shows average heart rate, effort, mood, wind, gadgets and
  tags (as chips). The source is not a column. The **Sync ID** column (`*`),
  hidden by default, shows the Wahoo workout ID of an imported ride in a
  fixed-width font, can be sorted and filtered (equals, blank, not blank) and is
  empty for manual and merged activities. Missing values are shown as
  "—", never as 0. Users can search names and descriptions and filter by an inclusive
  date range from the line above the grid. The range starts
  as the last 7 days (`now-7d` to open end); clearing the start shows every
  activity, and a bound cannot be chosen in the future. Each bound of
  the date range and each date column filter takes either a fixed date or a
  relative date such as `now-30d/d` (see the glossary), which is resolved
  each time the list is loaded. Column filters
  provide text, date and numeric operators, plus checklists for type, bicycle,
  tags, effort, mood, wind and gadgets. All filters are applied by the server and
  combine with AND semantics; multiple selected values in a checklist match
  any selected value. The optional elapsed time is a further column, hidden by
  default and neither sortable nor filterable. Filter and sort state is kept in the URL. Sorting is
  server-side across all matching activities, not only the loaded page, and
  supports multiple sort columns; newest first is the default. Type,
  name, description, bicycle, gadgets and tags are not sortable because
  their stored values would not sort in their natural order; effort, mood and
  wind sort by their number. The number of
  matching activities is shown above the grid.
- Saved views store the URL-backed filters and sort order together with column
  order, visibility, width and pinning on the server, per user, so they are
  available on every device. Reset Filters
  clears the filters while keeping the time range, the current sort and the column
  layout. From the `md` width up, each column of the column menu can be pinned
  left or right, so that it stays in view while the others scroll; a pin that
  would leave less than a third of the table to scroll is refused. The row
  actions stay pinned on the left. Choosing "no view" resets the filters, restores the default sort and column layout, and leaves
  saved views intact. The grid loads further cursor pages automatically when the user
  scrolls to the end; a failed page load offers an explicit retry.
- A user can temporarily pin multiple activities above the filtered results.
  Newly created activities are pinned while the server refreshes the sorted and
  filtered list; the user can also pin existing rows. Unpinning removes only
  that activity from the pinned area without changing the server-owned list.
- Table cells are directly editable for every functional input field,
  including date and start time, tags, gadgets and minimum/average/maximum
  heart rate. Date and start time and the duration are typed or picked in
  popup cell editors; durations and elapsed times are shown and edited to the
  second as `h:mm:ss` (typed as `h:mm:ss`, `h:mm` or whole or decimal hours,
  or picked with hours, minutes and seconds that keep each other's values);
  a duration is at most 596523:14:07 (the stored 32-bit seconds), and a
  rejected edit keeps the old value without saving. The duration column filter
  takes the same input and sends seconds to the API.
  The elapsed time (start to end, stops included) is optional, is edited the
  same way and must not be shorter than the duration; an empty value means the
  same as the duration.
  Calculated and system-managed values remain read-only. "Add
  activity" immediately creates a row with the most recent activity type (or
  none), the current date and time, a one-minute duration, zero distance and a
  localized "New Activity" description.
  The row is pinned while the user completes it through inline cell editing.
  There is no copy function. Type, bicycle,
  gadgets and tags are chosen with a searchable entity picker that one click or
  Enter opens, in the table and in the edit dialog of the calendar: type and
  bicycle take one value or none, gadgets and tags any number. The Events
  table chooses type and tags the same way and a bicycle or gadget (one value
  or none) in a single equipment picker. A missing tag or activity type is created inside the picker, which
  also links to the page "Tags and types" (opened in a new tab). A filter,
  link or saved view that names a deleted type or tag drops that value. Delete requires
  confirmation and warns when the activity belongs to a merge.
- Calendar view with weekly summary inspired by TrainingPeaks.
- Full CRUD for manual and synchronized activities.
- Wahoo sync button on the Activities page, shown when the server has Wahoo set
  up; without a connection it leads to Settings.
- Display of the last synchronization time or error.
- Preview with duplicate review before anything is imported, and a summary
  afterwards.
- Imported activities have source `Wahoo`, no bicycle, take the Wahoo workout
  name as their activity name (cut to 150 characters) and are edited and
  deleted like manual ones. Rides imported before the name existed keep the
  Wahoo name in their description.

## Editability

All functional input fields are editable unless they are calculated or
system-managed; those are marked with `*` and are read-only wherever they are
displayed. The [data model](data-model.md#activity-fields) lists which is which.

## Soft delete and Wahoo synchronization

Deleted activities are not physically removed. Instead, `deletedAt` is set.
Normal lists, detail views, calendar views and dashboard analyses include only
active activities. During Wahoo synchronization, an activity that was already
soft-deleted must not be created or reactivated as an active activity.
Synchronization matches external references within the authenticated owner
context and reports failures explicitly.

```mermaid
stateDiagram-v2
    [*] --> Active: Created manually or imported from Wahoo
    Active --> SoftDeleted: Deleted, deletedAt is set
    SoftDeleted --> SoftDeleted: Wahoo synchronization skips it
    note right of SoftDeleted
        Hidden from lists, details, calendar and dashboard.
        Never reactivated by synchronization.
    end note
```

## Activity fields

The fields, their ranges and whether they can be edited are listed in the
[data model](data-model.md#activity-fields).

Effort, mood and wind are **rating scales**. Each step has a number, an emoji and a
translated text, and every place shows all three: table chips, sliders and
checklist filters. A narrow table column hides the text and keeps it in the
tooltip and the accessible name. The table and the edit dialog set a rating
with the same slider.

## Merging activities

Activities can be merged into one **merged activity**, for example when a
device was switched off during a stop and recorded two tracks. The merged
activity is an activity of its own (source `Merged`). It is listed and counted
instead of its **original activities**, which stay stored and are hidden
everywhere. An original belongs to at most one merge. Merging a merged activity with
others merges flat: the old merged activity is removed and its originals join
the new merge. If fewer than two originals remain, the merge is split. See [`data-model.md`](data-model.md#activity-merges) and
[ADR-020](../copilot/adr/ADR-020-merged-activity-as-activity-row.md).

The values of a merged activity and **Reset to originals** are defined in the
[data model](data-model.md#activity-merges).

### Merge in the Activities table

- **Merge column.** One `Merge` column holds the checkbox of every row and, on
  a merged activity, the button that opens its originals. The column is
  filterable (merged, not merged). Users who do not merge hide the column in
  the display settings; the `Merge (n)` button is hidden with it and ticked rows
  are cleared.
- **Create.** With at least two rows ticked in the merge column, `Merge (n)`
  opens a preview of the merged activity (start, duration, elapsed time,
  distance, elevation gain, average heart rate and the list of the selected activities). Nothing is
  saved until the user chooses *Save merge*; *Cancel* discards it. A ticked
  merged activity is merged flat, and the preview says so. If the activities
  differ in day, type or bicycle, the preview warns but still allows the merge.
- **Display.** The table, the calendar and all totals show only the merged
  activity. Its merge column shows the button that opens the originals.
- **Edit.** The originals dialog is addressed by the URL parameter
  `merge=<id>` (a link opens it, the back button closes it; it is not
  remembered with the page filters) and can be switched to full screen; on a
  phone it always fills the screen. It shows the originals in a table with the
  columns of the Activities table, where they can be edited inline (edits of an
  original do not change the merged activity until it is reset). It lets the
  user remove one, add the activities currently ticked in the table, reset the
  merged activity to its originals and split the merge, each after a
  confirmation where values are lost. Removing an original from a merge of two splits it.
- **Delete.** Deleting a merged activity asks for a confirmation that tells
  the user the original activities are deleted too.
- **Counting.** The Dashboard, calendar week summary, fitness, fatigue and
  form, Body-Stats and equipment usage count the merged activity once; the
  hidden originals never count.

## Calendar weekly summary

The Activities navigation entry opens whichever of the two views the user had
open last in this browser.

The calendar view is its own page, `/activities/calendar`, next to the Activities table. It shows whole weeks (Monday to Sunday) as an endless scrolling list: it opens at the current week (or the first week of the month in `?month=YYYY-MM`), the header names the month of the week in view and offers Today and previous and next week buttons, and opens a month picker when clicked to jump to a month (the calendar scrolls to that month's first week), and earlier or later weeks are loaded while scrolling. Every day is a day bucket with one card per activity; a bucket that is too small scrolls vertically. A week summary column follows the seven days of each week and shows the week's number (CW). The filters (type, bicycle, tag, search) are popovers in the header banner. No month total is shown.

The week summary shows time, distance, TSS and elevation gain of the week's activities, and fitness, fatigue and form. All values respect the active filters: the calendar uses the same type, bicycle, tag, quick and numeric column filters as the table (the calendar has no wind control; a wind filter from the URL still applies); the table's date range does not apply, because the calendar has its own scroll position. Fitness, fatigue and form are computed from the filtered activities only, including the 126 days (three times the fitness time constant) before the loaded weeks for warm-up, and are the values at the end of the week (at today for the current week; none for future weeks). Under a filter they therefore describe the load of the matching activities, not the athlete's overall form.

A card opens an edit dialog with every property the table lets you change, grouped into the sections Activity (name first, date and time, type), Performance (duration, elapsed time, distance, elevation gain, TSS), Heart rate, Feeling and conditions (effort, mood, wind), Equipment and tags (bicycle, gadgets, tags) and Notes (description). Header and footer stay visible while the content scrolls, Delete sits in the footer apart from Cancel and Save and asks for confirmation, a failed save focuses the first invalid field, and on a phone the dialog uses the full screen. After a change the calendar and its summaries reload.

## Open technical learning points

- Check how Wahoo rides can be reliably recognized as indoor.
- Define how TSS is calculated when no power or heart-rate data is available.
