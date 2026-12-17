import type { ColDef } from 'ag-grid-community'
import { TooltipHeader } from './TooltipHeader'

/** Gives the column a header whose label explains the column in a tooltip. */
export function withHeaderHint<TData>(column: ColDef<TData>, hint: string): ColDef<TData> {
  return {
    ...column,
    headerComponentParams: {
      ...column.headerComponentParams,
      innerHeaderComponent: TooltipHeader,
      innerHeaderComponentParams: { hint },
    },
  }
}

/** Gives every column that has a hint, found by its colId or field, a header with a tooltip. */
export function withHeaderHints<TData>(
  columns: ColDef<TData>[],
  hintFor: (columnId: string) => string | undefined,
): ColDef<TData>[] {
  return columns.map((column) => {
    const columnId = column.colId ?? column.field
    const hint = columnId ? hintFor(columnId) : undefined
    return hint ? withHeaderHint(column, hint) : column
  })
}
