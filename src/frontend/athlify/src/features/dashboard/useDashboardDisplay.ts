import { useCallback, useMemo, useState } from 'react'
import type { GridColumnState } from '../../components/ag-grid/useGridColumnPreferences'
import {
  DASHBOARD_EXTRA_STORAGE_KEY,
  defaultDashboardExtra,
  parseDashboardExtra,
  type DashboardViewExtra,
} from './dashboardPreferences'
import {
  DASHBOARD_COLUMN_STORAGE_KEY,
  parseDashboardColumnState,
  serializeDashboardColumnState,
  withDefaultColumns,
} from './dashboardTableColumns'

export interface DashboardDisplay {
  /** All table columns in their order; both compared tables show them. */
  columns: GridColumnState[]
  extra: DashboardViewExtra
  /** Takes over what a table reports; the table stores its own changes. */
  setColumns: (columns: GridColumnState[]) => void
  /** Shows other columns, for example a preset's, and stores them. */
  applyColumns: (columns: GridColumnState[]) => void
  setExtra: (change: Partial<DashboardViewExtra>) => void
  reset: () => void
}

function readStored(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch (error) {
    console.error('Could not restore the dashboard display settings.', error)
    return null
  }
}

function store(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch (error) {
    console.error('Could not save the dashboard display settings.', error)
  }
}

/** Table columns, charts and table width: what the browser remembers and a preset holds. */
export function useDashboardDisplay(): DashboardDisplay {
  const [columns, setColumnState] = useState(() =>
    withDefaultColumns(parseDashboardColumnState(readStored(DASHBOARD_COLUMN_STORAGE_KEY))),
  )
  const [extra, setExtraState] = useState(() =>
    parseDashboardExtra(readStored(DASHBOARD_EXTRA_STORAGE_KEY)),
  )

  const setColumns = useCallback((reported: GridColumnState[]) => {
    const next = withDefaultColumns(reported)
    setColumnState((current) =>
      serializeDashboardColumnState(current) === serializeDashboardColumnState(next)
        ? current
        : next,
    )
  }, [])

  const applyColumns = useCallback(
    (wanted: GridColumnState[]) => {
      store(DASHBOARD_COLUMN_STORAGE_KEY, serializeDashboardColumnState(withDefaultColumns(wanted)))
      setColumns(wanted)
    },
    [setColumns],
  )

  const setExtra = useCallback((change: Partial<DashboardViewExtra>) => {
    setExtraState((current) => {
      const next = { ...current, ...change }
      store(DASHBOARD_EXTRA_STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const reset = useCallback(() => {
    store(DASHBOARD_COLUMN_STORAGE_KEY, null)
    store(DASHBOARD_EXTRA_STORAGE_KEY, null)
    setColumnState(withDefaultColumns([]))
    setExtraState(defaultDashboardExtra)
  }, [])

  return useMemo(
    () => ({ columns, extra, setColumns, applyColumns, setExtra, reset }),
    [columns, extra, setColumns, applyColumns, setExtra, reset],
  )
}
