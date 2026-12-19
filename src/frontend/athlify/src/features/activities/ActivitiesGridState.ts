import { createColumnStateCodec } from '../../components/ag-grid/gridStateCodec'
import type { SavedViewCodec, StoredSavedView } from '../../components/saved-views/useSavedViews'
import type { GridColumnState } from '../../components/ag-grid/useGridColumnPreferences'
import { applyActivityQuery, parseActivityQuery, type ActivityQuery } from './activityQuery'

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
  'actions',
] as const

export type ActivitiesColumnState = GridColumnState

/** The stored payload of an Activities saved view: the query and the column layout. */
export type ActivitiesSavedViewData = {
  query: ActivityQuery
  columns: ActivitiesColumnState[]
  /** Whether the page uses the full screen width; undefined for views saved before the option. */
  fullWidth?: boolean
}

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

/** Stores the query as URL parameters, so the payload follows the URL format of the page. */
export const activitiesSavedViewCodec: SavedViewCodec<ActivitiesSavedViewData> = {
  version: 1,
  parse: (data, version) => {
    if (version !== 1 || !isRecord(data) || typeof data.query !== 'string') return null
    return {
      query: parseActivityQuery(new URLSearchParams(data.query)),
      columns: parseActivitiesColumnStateValue(data.columns),
      fullWidth: typeof data.fullWidth === 'boolean' ? data.fullWidth : undefined,
    }
  },
  serialize: ({ query, columns, fullWidth }) => ({
    query: applyActivityQuery(new URLSearchParams(), query).toString(),
    columns,
    ...(fullWidth !== undefined && { fullWidth }),
  }),
}
