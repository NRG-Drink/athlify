import { useCallback, useMemo, useState } from 'react'
import { updateRememberedSearch } from '../../components/useRememberedSearch'
import { useQuickFilterDraft } from '../../components/ag-grid/useQuickFilterDraft'
import {
  activityFilterModel,
  applyActivityQuery,
  defaultActivitySort,
  parseActivityQuery,
  splitActivityFilterModel,
  type ActivityGridFilterModel,
  type ActivityQuery,
  type ActivitySort,
} from './activityQuery'
import { setActivityFilterValues, type ActivityFilterKey } from './activityFilters'
import {
  ACTIVITIES_COLUMN_STORAGE_KEY,
  activitiesSavedViewCodec,
  type ActivitiesColumnState,
  type ActivitiesSavedView,
} from './ActivitiesGridState'
import { useSavedViewControls } from '../../components/saved-views/useSavedViewControls'
import { useSavedViews } from '../../components/saved-views/useSavedViews'
import { localDateKey, yearStartKey } from '../../lib/period'

export const ACTIVITIES_SEARCH_STORAGE_KEY = 'athlify.activities.search.v1'
const ACTIVITIES_VIEW_STORAGE_KEY = 'athlify.activities.view.v1'

type ReplaceParams = (params: URLSearchParams) => void

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value !== null && typeof value === 'object') {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => `${JSON.stringify(key)}:${stableStringify(nested)}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'undefined'
}

export function useActivitiesPageState(
  searchParams: URLSearchParams,
  replaceParams: ReplaceParams,
) {
  const query = useMemo(() => parseActivityQuery(searchParams), [searchParams])
  const changeQuery = useCallback(
    (next: ActivityQuery) => replaceParams(applyActivityQuery(searchParams, next)),
    [replaceParams, searchParams],
  )
  const commitQuickFilter = useCallback(
    (quickFilter: string) => changeQuery({ ...query, quickFilter }),
    [changeQuery, query],
  )
  const flushQuickFilter = useCallback(
    (value: string) =>
      updateRememberedSearch(ACTIVITIES_SEARCH_STORAGE_KEY, (params) =>
        applyActivityQuery(params, { ...parseActivityQuery(params), quickFilter: value }),
      ),
    [],
  )
  const { quickFilter, onQuickFilterChange, showWrittenValue } = useQuickFilterDraft(
    query.quickFilter,
    commitQuickFilter,
    flushQuickFilter,
  )
  const currentQuery = useMemo(() => ({ ...query, quickFilter }), [query, quickFilter])
  const filterModel = useMemo(() => activityFilterModel(query), [query])
  const [columnState, setColumnState] = useState<ActivitiesColumnState[]>([])
  const [resetTableVersion, setResetTableVersion] = useState(0)
  const savedViews = useSavedViews('ACTIVITIES', activitiesSavedViewCodec)

  const onFromFilterChange = useCallback(
    (fromFilter: string) => changeQuery({ ...currentQuery, fromFilter }),
    [changeQuery, currentQuery],
  )
  const onToFilterChange = useCallback(
    (toFilter: string) => changeQuery({ ...currentQuery, toFilter }),
    [changeQuery, currentQuery],
  )
  const onFilterYearToDate = useCallback(() => {
    const now = new Date()
    const fromFilter = yearStartKey(now)
    changeQuery({ ...currentQuery, fromFilter, toFilter: localDateKey(now) })
  }, [changeQuery, currentQuery])

  const onResetFilters = useCallback(() => {
    showWrittenValue('')
    changeQuery({
      ...currentQuery,
      filters: {},
      gridFilters: {},
      quickFilter: '',
      fromFilter: '',
      toFilter: '',
    })
  }, [changeQuery, currentQuery, showWrittenValue])

  const onResetTable = useCallback(() => {
    showWrittenValue('')
    setColumnState([])
    setResetTableVersion((version) => version + 1)
    try {
      window.localStorage.removeItem(ACTIVITIES_COLUMN_STORAGE_KEY)
    } catch (error) {
      console.error('Could not reset Activities column preferences.', error)
    }
    changeQuery({
      filters: {},
      gridFilters: {},
      quickFilter: '',
      fromFilter: '',
      toFilter: '',
      sort: defaultActivitySort,
    })
  }, [changeQuery, showWrittenValue])

  const onGridStateChange = useCallback(
    (model: ActivityGridFilterModel, sort: ActivitySort) => {
      const split = splitActivityFilterModel(model)
      changeQuery({ ...currentQuery, ...split, sort })
    },
    [changeQuery, currentQuery],
  )
  const onActivityFilterChange = useCallback(
    (key: ActivityFilterKey, values: string[]) =>
      changeQuery({
        ...currentQuery,
        filters: setActivityFilterValues(currentQuery.filters, key, values),
      }),
    [changeQuery, currentQuery],
  )

  const applyView = useCallback(
    (view: ActivitiesSavedView) => {
      showWrittenValue(view.query.quickFilter)
      setColumnState(view.columns)
      changeQuery(view.query)
    },
    [changeQuery, showWrittenValue],
  )
  const viewMatches = useCallback(
    (view: ActivitiesSavedView) =>
      applyActivityQuery(new URLSearchParams(), view.query).toString() ===
        applyActivityQuery(new URLSearchParams(), currentQuery).toString() &&
      stableStringify(view.columns) === stableStringify(columnState),
    [columnState, currentQuery],
  )
  const currentView = useMemo(
    () => (columnState.length > 0 ? { query: currentQuery, columns: columnState } : undefined),
    [columnState, currentQuery],
  )
  const views = useSavedViewControls({
    savedViews,
    current: currentView,
    matches: viewMatches,
    apply: applyView,
    clear: onResetTable,
    storageKey: ACTIVITIES_VIEW_STORAGE_KEY,
  })

  return {
    query,
    filterModel,
    columnState,
    resetTableVersion,
    onColumnStateChange: setColumnState,
    onGridStateChange,
    filters: {
      quickFilter,
      fromFilter: query.fromFilter,
      toFilter: query.toFilter,
      activityFilters: currentQuery.filters,
      onQuickFilterChange,
      onFromFilterChange,
      onToFilterChange,
      onFilterYearToDate,
      onResetFilters,
      onActivityFilterChange,
    },
    views,
  }
}

export type ActivitiesPageState = ReturnType<typeof useActivitiesPageState>
