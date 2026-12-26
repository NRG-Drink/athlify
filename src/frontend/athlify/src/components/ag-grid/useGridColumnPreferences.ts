import type { ColumnState, GridApi } from 'ag-grid-community'
import { useCallback, useEffect } from 'react'

export type GridColumnState = Pick<ColumnState, 'colId' | 'width' | 'hide' | 'pinned' | 'flex'>

export type ColumnPin = 'left' | 'right' | null

export const columnPin = ({ pinned }: GridColumnState): ColumnPin =>
  pinned === 'left' || pinned === 'right' ? pinned : null

export const withColumnPinned = <TState extends GridColumnState>(
  columns: readonly TState[],
  columnId: string,
  pinned: ColumnPin,
) => columns.map((column) => (column.colId === columnId ? { ...column, pinned } : column))

/** The share of the grid that the pinned columns must leave for scrolling. */
const MIN_SCROLL_SHARE = 1 / 3

/** Whether the column can join the pinned ones; a grid width of 0 means it is not known. */
export function pinLeavesRoomToScroll(
  columns: readonly GridColumnState[],
  columnId: string,
  gridWidth: number,
) {
  const target = columns.find((column) => column.colId === columnId)
  if (!gridWidth || !target || columnPin(target)) return true
  const pinnedWidth = columns
    .filter((column) => !column.hide && (column === target || columnPin(column)))
    .reduce((sum, { width }) => sum + (width ?? 0), 0)
  return pinnedWidth <= gridWidth * (1 - MIN_SCROLL_SHARE)
}

export const visibleColumnIds = (columns: readonly GridColumnState[]) =>
  columns.filter(({ hide }) => !hide).map(({ colId }) => colId)

export const withColumnVisible = <TState extends GridColumnState>(
  columns: readonly TState[],
  columnId: string,
  visible: boolean,
) => columns.map((column) => (column.colId === columnId ? { ...column, hide: !visible } : column))

interface UseGridColumnPreferencesOptions<TRow, TState extends GridColumnState> {
  gridApi: GridApi<TRow> | null
  storageKey: string
  /** Names the grid in the console message when the browser storage fails. */
  storageLabel: string
  /** The column state the page wants the grid to show, for example from a saved view. */
  columnState: TState[]
  parse: (raw: string | null) => TState[]
  serialize: (state: TState[]) => string
  onColumnStateChange: (columns: TState[]) => void
}

/** Restores, persists and reports the column order, width and visibility of a grid. */
export function useGridColumnPreferences<TRow, TState extends GridColumnState>({
  gridApi,
  storageKey,
  storageLabel,
  columnState,
  parse,
  serialize,
  onColumnStateChange,
}: UseGridColumnPreferencesOptions<TRow, TState>) {
  const reportColumnState = useCallback(
    (api: GridApi<TRow>) => {
      const state = parse(serialize(api.getColumnState() as TState[]))
      onColumnStateChange(state)
    },
    [onColumnStateChange, parse, serialize],
  )

  const persistColumnState = useCallback(
    (api: GridApi<TRow>) => {
      const state = serialize(api.getColumnState() as TState[])
      reportColumnState(api)
      try {
        window.localStorage.setItem(storageKey, state)
      } catch (error) {
        console.error(`Could not save ${storageLabel} column preferences.`, error)
      }
    },
    [reportColumnState, serialize, storageKey, storageLabel],
  )

  const restoreColumnState = useCallback(
    (api: GridApi<TRow>) => {
      try {
        const stored = parse(window.localStorage.getItem(storageKey))
        if (stored.length > 0) api.applyColumnState({ state: stored, applyOrder: true })
      } catch (error) {
        console.error(`Could not restore ${storageLabel} column preferences.`, error)
      }
      reportColumnState(api)
    },
    [parse, reportColumnState, storageKey, storageLabel],
  )

  useEffect(() => {
    if (!gridApi || columnState.length === 0) return
    if (serialize(gridApi.getColumnState() as TState[]) !== serialize(columnState)) {
      gridApi.applyColumnState({ state: columnState, applyOrder: true })
    }
  }, [columnState, gridApi, serialize])

  return { persistColumnState, restoreColumnState }
}
