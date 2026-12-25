import {
  createColumnStateCodec,
  createGridFiltersCodec,
  type GridFilters,
  type GridSavedViewData,
} from '../../components/ag-grid/gridStateCodec'
import { createPageViewCodec } from '../../components/saved-views/createPageViewCodec'
import type { StoredSavedView } from '../../components/saved-views/useSavedViews'
import type { GridColumnState } from '../../components/ag-grid/useGridColumnPreferences'
import {
  activityFilterModel,
  parseActivityFilterModelValue,
  parseActivityQuery,
  parseActivitySortValue,
} from './activityQuery'

export const ACTIVITIES_COLUMN_STORAGE_KEY = 'athlify.activities.columns.v1'

export const activitiesColumnIds = [
  'date',
  'name',
  'type',
  'description',
  'time',
  'elapsedTime',
  'distance',
  'bike',
  'elevationGain',
  'averageSpeed',
  'tss',
  'heartRate',
  'heartRateMin',
  'heartRateMax',
  'effort',
  'mood',
  'wind',
  'gadgets',
  'tags',
  'merge',
  'wahooWorkoutId',
  'actions',
] as const

export type ActivitiesColumnState = GridColumnState

export type ActivitiesSavedViewData = GridSavedViewData<ActivitiesColumnState>

export type ActivitiesSavedView = StoredSavedView<ActivitiesSavedViewData>

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

const columnStateCodec = createColumnStateCodec<ActivitiesColumnState>(
  activitiesColumnIds,
  (columns) => {
    const actions = columns.find(({ colId }) => colId === 'actions')
    if (!actions) return columns
    return [{ ...actions, pinned: 'left' }, ...columns.filter(({ colId }) => colId !== 'actions')]
  },
  { vehicle: 'bike' },
)

export const parseActivitiesColumnState = columnStateCodec.parse
export const parseActivitiesColumnStateValue = columnStateCodec.parseValue
export const serializeActivitiesColumnState = columnStateCodec.serialize

function readQueryPayload(data: unknown): ActivitiesSavedViewData | null {
  if (!isRecord(data) || typeof data.query !== 'string') return null
  const params = new URLSearchParams(data.query)
  const query = parseActivityQuery(params)
  const columns = parseActivitiesColumnStateValue(data.columns)
  return {
    filters: {
      quick: query.quickFilter,
      from: params.get('from') ?? '',
      to: query.toFilter,
      grid: activityFilterModel(query),
    },
    sort: query.sort,
    columns: columns.length > 0 ? columns : undefined,
    fullWidth: typeof data.fullWidth === 'boolean' ? data.fullWidth : undefined,
  }
}

export const activitiesSavedViewCodec = createPageViewCodec<
  GridFilters,
  undefined,
  ActivitiesColumnState
>({
  version: 2,
  filters: createGridFiltersCodec(parseActivityFilterModelValue),
  parseColumns: parseActivitiesColumnStateValue,
  parseSort: parseActivitySortValue,
  legacy: { 1: readQueryPayload },
})

/** The columns the user can show or hide. */
export const activitiesToolbarColumnIds = activitiesColumnIds.filter((id) => id !== 'actions')

/** The `columns.*` translation keys of the columns whose key differs from their id. */
export const activitiesColumnLabelKeys = {
  time: 'duration',
  averageSpeed: 'speed',
  wahooWorkoutId: 'syncId',
}
