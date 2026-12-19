import { createColumnStateCodec } from '../../components/ag-grid/gridStateCodec'
import type { GridColumnState } from '../../components/ag-grid/useGridColumnPreferences'

export const DASHBOARD_COLUMN_STORAGE_KEY = 'athlify.dashboard.columns.v1'

/** The table's columns in default order; the ones in `optionalColumnIds` start hidden. */
export const dashboardColumnIds = [
  'period',
  'count',
  'hours',
  'distance',
  'elevationGain',
  'tss',
  'speed',
  'weight',
  'bodyFat',
  'muscle',
  'water',
  'bone',
  'ctl',
  'atl',
  'tsb',
  'events',
] as const

export type DashboardColumnId = (typeof dashboardColumnIds)[number]

export const optionalColumnIds: readonly DashboardColumnId[] = [
  'bodyFat',
  'water',
  'bone',
  'atl',
  'tsb',
]

/** Width of each column in pixels before the user resizes it. */
export const dashboardColumnWidths: Readonly<Record<DashboardColumnId, number>> = {
  period: 150,
  count: 110,
  hours: 100,
  distance: 120,
  elevationGain: 120,
  tss: 90,
  speed: 110,
  weight: 120,
  bodyFat: 120,
  muscle: 120,
  water: 120,
  bone: 120,
  ctl: 120,
  atl: 100,
  tsb: 100,
  events: 240,
}

/** The column state of a table the user has not changed. */
export const defaultDashboardColumns: readonly GridColumnState[] = dashboardColumnIds.map(
  (colId) => ({
    colId,
    width: dashboardColumnWidths[colId],
    hide: optionalColumnIds.includes(colId),
    pinned: colId === 'period' ? 'left' : null,
  }),
)

const columnStateCodec = createColumnStateCodec(dashboardColumnIds)

export const parseDashboardColumnState = columnStateCodec.parse
export const parseDashboardColumnStateValue = columnStateCodec.parseValue
export const serializeDashboardColumnState = columnStateCodec.serialize

/** All columns in their stored order, with the defaults for whatever a stored state leaves out. */
export function withDefaultColumns(columns: readonly GridColumnState[]): GridColumnState[] {
  const remaining = new Map(defaultDashboardColumns.map((column) => [column.colId, column]))
  const known = columns.flatMap((column): GridColumnState[] => {
    const fallback = remaining.get(column.colId)
    if (!fallback) return []
    remaining.delete(column.colId)
    const merged = { ...fallback, ...column }
    return [column.colId === 'period' ? { ...merged, hide: false, pinned: 'left' } : merged]
  })
  return [...known, ...remaining.values()]
}
