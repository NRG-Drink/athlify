import {
  createGridStateCodec,
  type GridFilterModel,
  type GridSavedView,
  type GridSortModel,
} from '../../components/ag-grid/gridStateCodec'
import type { ValueCodec } from '../../components/saved-views/pageView'
import type { GridColumnState } from '../../components/ag-grid/useGridColumnPreferences'
import type { ChartKind } from '../dashboard/dashboardMetrics'
import { parseChartKinds } from '../dashboard/dashboardPreferences'
import type { ChartGrouping } from '../../lib/aggregate'
import { chartGroupings } from './bodyStatsChartView'
import { parseMetricKeys, type BodyStatsMetricKey } from './bodyStatsMetrics'

export const BODY_STATS_COLUMN_STORAGE_KEY = 'athlify.bodyStats.columns.v1'
export const BODY_STATS_FILTER_PREFIX = 'filter.'
export const BODY_STATS_FILTERS_PARAM = 'gridFilters'
export const BODY_STATS_SORT_PARAM = 'gridSort'
export const BODY_STATS_QUICK_PARAM = 'q'
export const BODY_STATS_FROM_PARAM = 'tableFrom'
export const BODY_STATS_TO_PARAM = 'tableTo'

export const bodyStatsColumnIds = [
  'actions',
  'id',
  'date',
  'bucket',
  'weight',
  'bodyFatPercentage',
  'musclePercentage',
  'waterPercentage',
  'boneMass',
  'comment',
] as const

const bodyStatsFilterColumnIds = [
  'id',
  'date',
  'weight',
  'bodyFatPercentage',
  'musclePercentage',
  'waterPercentage',
  'boneMass',
  'comment',
] as const

export const bodyStatsSortableColumnIds = bodyStatsFilterColumnIds

export type BodyStatsFilterModel = GridFilterModel
export type BodyStatsSortModel = GridSortModel
export type BodyStatsColumnState = GridColumnState

/** The chart state that a saved view stores next to the table's filters. */
export interface BodyStatsChartSelection {
  metrics: BodyStatsMetricKey[]
  /** Chart type per metric id (`body.<key>`), only for the selected metrics. */
  kinds: Record<string, ChartKind>
  /** The grouping the user chose for the chart; null lets the span decide. */
  grouping: ChartGrouping | null
}

export type BodyStatsSavedView = GridSavedView<BodyStatsColumnState, BodyStatsChartSelection>

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function coerceNumbers(model: GridFilterModel): GridFilterModel {
  return Object.fromEntries(
    Object.entries(model).map(([column, value]) => {
      if (!isRecord(value)) return [column, value]
      const next = { ...value }
      for (const key of ['filter', 'filterTo']) {
        const raw = next[key]
        if (column !== 'comment' && typeof raw === 'string' && raw.trim() !== '') {
          const number = Number(raw)
          if (Number.isFinite(number)) next[key] = number
        }
      }
      return [column, next]
    }),
  )
}

const bodyStatsChartCodec: ValueCodec<BodyStatsChartSelection> = {
  parse: (raw) => {
    if (!isRecord(raw)) return undefined
    const metrics = parseMetricKeys(raw.metrics)
    if (metrics.length === 0) return undefined
    const grouping = chartGroupings.find((candidate) => candidate === raw.grouping) ?? null
    return { metrics, kinds: parseChartKinds(raw.kinds), grouping }
  },
  serialize: (selection) => selection,
}

export const bodyStatsGridStateCodec = createGridStateCodec<
  BodyStatsColumnState,
  BodyStatsChartSelection
>({
  extra: bodyStatsChartCodec,
  columnIds: bodyStatsColumnIds,
  filterColumnIds: bodyStatsFilterColumnIds,
  sortableColumnIds: bodyStatsSortableColumnIds,
  filterPrefix: BODY_STATS_FILTER_PREFIX,
  filtersParam: BODY_STATS_FILTERS_PARAM,
  sortParam: BODY_STATS_SORT_PARAM,
  normalizeFilterModel: coerceNumbers,
})

export const parseBodyStatsFilterModel = bodyStatsGridStateCodec.parseFilterModel
export const parseBodyStatsFilterModelValue = bodyStatsGridStateCodec.parseFilterModelValue
export const parseBodyStatsSortModel = bodyStatsGridStateCodec.parseSortModel
export const parseBodyStatsSortModelValue = bodyStatsGridStateCodec.parseSortModelValue
export const applyBodyStatsGridState = bodyStatsGridStateCodec.applyGridState
export const parseBodyStatsColumnState = bodyStatsGridStateCodec.columns.parse
export const parseBodyStatsColumnStateValue = bodyStatsGridStateCodec.columns.parseValue
export const serializeBodyStatsColumnState = bodyStatsGridStateCodec.columns.serialize

/** The columns the user can show or hide. */
export const bodyStatsToolbarColumnIds = bodyStatsColumnIds.filter((column) => column !== 'actions')
