import { useCallback, useMemo, useState } from 'react'
import {
  activityFilterModel,
  applyActivityQuery,
  defaultActivitySort,
  splitActivityFilterModel,
  type ActivityGridFilterModel,
  type ActivitySort,
} from './activityQuery'
import { pruneActivityFilters, type KnownActivityIds } from './activityFilters'
import {
  ACTIVITIES_SEARCH_STORAGE_KEY,
  useActivityFilterState,
  type ReplaceParams,
} from './useActivityFilterState'
import {
  ACTIVITIES_COLUMN_STORAGE_KEY,
  activitiesSavedViewCodec,
  type ActivitiesColumnState,
  type ActivitiesSavedView,
} from './ActivitiesGridState'
import { useSavedViewControls } from '../../components/saved-views/useSavedViewControls'
import { useSavedViews } from '../../components/saved-views/useSavedViews'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'
import { localDateKey, yearStartKey } from '../../lib/period'

const ACTIVITIES_VIEW_STORAGE_KEY = 'athlify.activities.view.v1'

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
  known: KnownActivityIds,
) {
  const {
    query,
    currentQuery,
    changeQuery,
    quickFilter,
    onQuickFilterChange,
    showWrittenValue,
    onActivityFilterChange,
  } = useActivityFilterState(searchParams, replaceParams, ACTIVITIES_SEARCH_STORAGE_KEY, known)
  const filterModel = useMemo(() => activityFilterModel(query), [query])
  const [columnState, setColumnState] = useState<ActivitiesColumnState[]>([])
  const [resetTableVersion, setResetTableVersion] = useState(0)
  const savedViews = useSavedViews('ACTIVITIES', activitiesSavedViewCodec)
  const [fullWidth, setFullWidth] = usePageFullWidth('activities')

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
  const existing = useCallback(
    (view: ActivitiesSavedView) => ({
      ...view.query,
      filters: pruneActivityFilters(view.query.filters, known),
    }),
    [known],
  )
  const applyView = useCallback(
    (view: ActivitiesSavedView) => {
      showWrittenValue(view.query.quickFilter)
      setColumnState(view.columns)
      if (view.fullWidth !== undefined) setFullWidth(view.fullWidth)
      changeQuery(existing(view))
    },
    [changeQuery, existing, setFullWidth, showWrittenValue],
  )
  const viewMatches = useCallback(
    (view: ActivitiesSavedView) =>
      applyActivityQuery(new URLSearchParams(), existing(view)).toString() ===
        applyActivityQuery(new URLSearchParams(), currentQuery).toString() &&
      stableStringify(view.columns) === stableStringify(columnState) &&
      (view.fullWidth === undefined || view.fullWidth === fullWidth),
    [columnState, currentQuery, existing, fullWidth],
  )
  const currentView = useMemo(
    () =>
      columnState.length > 0 ? { query: currentQuery, columns: columnState, fullWidth } : undefined,
    [columnState, currentQuery, fullWidth],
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
      columnFilterCount: Object.keys(filterModel).length,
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
