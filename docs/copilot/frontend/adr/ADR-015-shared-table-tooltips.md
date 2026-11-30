# ADR-015: Data tables share one Chakra tooltip implementation

**Date**: 2026-11-29
**Status**: Proposed
**Deciders**: Frontend team (pending review)

## Context

The AG Grid tables (Dashboard, Activities, Body-Stats, Events) explained their
columns through AG Grid's native `headerTooltip` and `tooltipField` and through
the `title` attribute. These open on hover only, look different from the rest of
the application, and are not reachable by keyboard or touch. Some clipped cells
(notes, descriptions, tags) had no way to show their full text.

## Options Considered

### Option 1: Keep AG Grid's native tooltips

- Pros: No code; AG Grid positions them.
- Cons: No keyboard focus or long-press support, a different look per table,
  and a clipped cell is only found by hovering over it.

### Option 2: Shared Chakra tooltip with an AG Grid header and cell renderer

- Pros: One look and behaviour. Opens on hover, keyboard focus and long press.
  The text goes through i18next like the rest of the UI.
- Cons: A custom inner header component renders asynchronously in AG Grid
  React, and a clipped cell needs a measurement.

## Decision

**Chosen**: Option 2. `TableTooltip` (`components/ag-grid/`) wraps the Chakra
`Tooltip` and adds the long press. `withHeaderHints` sets the grid's
`innerHeaderComponent` so that sorting, filtering and resizing stay AG Grid's;
`TruncatedCell` and `TruncatedText` show the full text only while it is clipped.
Icon-only row actions are wrapped in `TableTooltip` and keep their `aria-label`.
Every column of the four tables has a hint under `*.columnHints.*`.

## Consequences

### Positive

- Header hints, clipped text and action names behave the same in every table.

### Negative / Trade-offs

- Tests wait for column headers instead of reading them synchronously.
- A clipped cell is measured with a `ResizeObserver` per cell.

## Implementation Notes

- `src/frontend/athlify/src/components/ag-grid/TableTooltip.tsx`,
  `tooltipColumns.ts`, `TooltipHeader.tsx`, `TruncatedCell.tsx`, `useLongPress.ts`.
- Learnings: [`../LEARNINGS.md`](../LEARNINGS.md).
