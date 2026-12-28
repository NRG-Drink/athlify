import type { ColDef } from 'ag-grid-community'

/** The backend's limit for descriptions and comments; AG Grid stops at 200 without it. */
const LONG_TEXT_MAX_LENGTH = 2000

export const longTextColDef = {
  cellEditor: 'agLargeTextCellEditor',
  cellEditorPopup: true,
  cellEditorParams: { maxLength: LONG_TEXT_MAX_LENGTH },
} satisfies ColDef
