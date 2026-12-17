# ADR-025: Keyboard model of editable grid cells

**Date**: 2026-12-06
**Status**: Proposed
**Deciders**: Frontend team (pending review)

## Context

The Activities, Events and Body stats grids edit cells inline. Every grid used
the AG Grid defaults, and the custom editors handled keys on their own: the
multi-select editor swallowed every `keydown`, so Enter, Tab and Escape never
reached the grid. A row could not be filled in with the keyboard alone, and
the pickers planned for the Activities table (issue 187) would each have
decided again how to open, confirm, cancel and give the focus back.

## Options Considered

### Option 1: Keep the AG Grid defaults

- Pros: No code.
- Cons: Enter confirms but stays on the cell, so a row needs Enter plus
  arrow keys; each editor keeps its own key handling.

### Option 2: One model in the grid plus one editor frame

- Pros: Every grid and every editor behaves alike; later pickers only follow
  the contract.
- Cons: A shared `suppressKeyboardEvent` has to know which editors keep Enter.

### Option 3: `stopEditingWhenCellsLoseFocus`

- Pros: Confirms an edit when the focus leaves the editor.
- Cons: A popup editor (calendar, time picker) lives outside the cell, so
  using it counts as losing focus and ends the edit early. Rejected.

## Decision

**Chosen**: Option 2.

- Enter or typing on a focused cell opens its editor (AG Grid default).
- Enter or Tab confirms and moves to the next editable cell, also into the next
  row; Shift+Enter or Shift+Tab moves to the previous one. Read-only cells are
  skipped. The model lives in `gridKeyboardColDef`
  (`enterMovesToNextEditableCell`), merged into the `defaultColDef` of
  `AgGridTable`, so every grid has it.
- Escape cancels the edit and AG Grid puts the focus back on the cell.
- An element keeps Enter when it is a text area, a button, a link, an AG Grid
  rich select, an element with `aria-expanded="true"` or an element marked
  `data-editor-owns-enter`.
- Tab inside an editor with several fields (date and time) first visits its
  fields and moves to the next cell from the last one.
- Enter or F2 on a read-only cell that holds controls (merge checkbox, pin and
  delete buttons) moves the focus to its first control, Tab moves between them,
  and Escape returns to the cell. Without Enter, Tab skips the cell, so a row
  stays quick to tab through.
- When a grid rebuilds its cells because `columnDefs` changed (ticking merge,
  pinning), `useRestoreControlFocus` gives the focus back to the control that
  had it; AG Grid would otherwise lose it with the destroyed element.
- Focus is never trapped: a custom editor must not stop Enter, Tab or Escape.
  `keepEditorKeysExceptNavigation` stops the other keys of a native control.
- Custom editors with a popup render inside `CellEditorFrame`, which focuses and
  selects the first text field when the editor opens.

## Consequences

- New pickers (entity picker, scale slider) use `CellEditorFrame` and follow
  the key contract above.
- The entity picker handles Enter and Tab itself, because it has to set the
  highlighted value before the grid moves on. Its search field is marked
  `data-editor-owns-navigation`, so the grid leaves both keys to it; Escape
  stays with the grid. It is built on a plain combobox and listbox instead of
  the Chakra `Combobox`, whose own key and blur handling would compete with
  the grid's.
- An editor that needs Enter (a text area) marks the element with
  `data-editor-owns-enter`.
- `enterNavigatesVerticallyAfterEdit` stays off; Enter moves sideways.
