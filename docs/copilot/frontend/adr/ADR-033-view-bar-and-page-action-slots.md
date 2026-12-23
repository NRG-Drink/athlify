# ADR-033: One view bar for data pages, with page actions placed by portal

**Date**: 2026-12-19
**Status**: Proposed
**Deciders**: Frontend team (pending review)

## Context

The data pages (Dashboard, Activities, Body-Stats, Events) each showed a
collapsible filter panel, a saved-view picker and a column picker above their
data, which pushed the data far down (#180). The page's actions, such as
adding an entry or starting a Wahoo synchronization, are owned by the grids and
components below, and on a phone they belong in the header or a bottom bar.

## Options Considered

### Option 1: Keep the collapsible panel and tighten it

- Pros: Smallest change.
- Cons: Open, it still takes most of the first screen; closed, it hides what is
  filtered.

### Option 2: Four chips, with the grids' actions lifted into the page

- Pros: Plain data flow.
- Cons: Grid state for creating, merging and reloading moves up into every
  page only to draw a button elsewhere.

### Option 3: Four chips, with actions rendered into layout slots

- Pros: Components keep their actions and state; the layout decides where the
  actions appear at each width.
- Cons: The DOM order follows the slots, not the components, and a slot needs
  exactly one mounted target.

## Decision

**Chosen**: Option 3. `ViewBar` shows the saved views on their own line and
below it the period, filter and display chips on every data page, the chips in
a row from `sm` and in a dock at the bottom of a phone. The saved view was first
a fourth chip; it got its own line because the views were not visible there and
switching took two actions. A component wraps an action in `PageActions` with a slot (`header` or
`primary`), and `PageActionsTarget` marks where that slot appears.

## Consequences

- A new data page supplies the contents of the chips to `ViewBar` instead of
  building its own filter layout.
- The views line costs one row of height on every data page. It stays one row:
  views that do not fit are under an arrow, so it never scrolls sideways.
- A new page action goes into a slot. The row has no spare width at `7xl`, so
  an added action has to be an icon or replace another.
- The dock reserves its height through `PAGE_BOTTOM_SPACE`, which the page,
  the viewport-filling grids and the toasts read.
