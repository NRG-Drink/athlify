import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { useChosenSavedView } from '../../components/saved-views/useChosenSavedView'
import {
  maxSavedViewNameLength,
  useSavedViews,
  type SavedViewControls,
} from '../../components/saved-views/useSavedViews'
import { localDateKey, yearStartKey } from '../../lib/period'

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
  const [quickFilterDraft, setQuickFilterDraft] = useState<{
    value: string
    basedOn: string
  } | null>(null)
  const quickFilter =
    quickFilterDraft?.basedOn === query.quickFilter ? quickFilterDraft.value : query.quickFilter
  const currentQuery = useMemo(() => ({ ...query, quickFilter }), [query, quickFilter])
  const filterModel = useMemo(() => activityFilterModel(query), [query])
  const [columnState, setColumnState] = useState<ActivitiesColumnState[]>([])
  const [resetTableVersion, setResetTableVersion] = useState(0)
  const savedViews = useSavedViews('ACTIVITIES', activitiesSavedViewCodec)
  const { items: savedViewItems, save: saveView, remove: removeView } = savedViews

  const changeQuery = useCallback(
    (next: ActivityQuery) => replaceParams(applyActivityQuery(searchParams, next)),
    [replaceParams, searchParams],
  )

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (quickFilter !== query.quickFilter) {
        changeQuery({ ...query, quickFilter })
      }
      setQuickFilterDraft(null)
    }, 250)
    return () => window.clearTimeout(timeout)
  }, [changeQuery, quickFilter, query])

  const onQuickFilterChange = useCallback(
    (value: string) => setQuickFilterDraft({ value, basedOn: query.quickFilter }),
    [query.quickFilter],
  )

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

  const onResetFilters = useCallback(
    () => {
      setQuickFilterDraft(null)
      changeQuery({
        ...currentQuery,
        filters: {},
        gridFilters: {},
        quickFilter: '',
        fromFilter: '',
        toFilter: '',
      })
    },
    [changeQuery, currentQuery],
  )

  const onResetTable = useCallback(() => {
    setQuickFilterDraft(null)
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
  }, [changeQuery])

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

  const { selectedId: selectedViewId, choose: chooseView } = useChosenSavedView(
    savedViewItems,
    (view) =>
      applyActivityQuery(new URLSearchParams(), view.query).toString() ===
        applyActivityQuery(new URLSearchParams(), currentQuery).toString() &&
      stableStringify(view.columns) === stableStringify(columnState),
  )

  const onSaveView = useCallback(
    async (rawName: string) => {
      const name = rawName.trim()
      if (
        !name ||
        name.length > maxSavedViewNameLength ||
        columnState.length === 0 ||
        savedViewItems.some((view) => view.name.toLocaleLowerCase() === name.toLocaleLowerCase())
      ) {
        return false
      }
      const savedId = await saveView(name, { query: currentQuery, columns: columnState })
      if (savedId) chooseView(savedId)
      return savedId !== null
    },
    [chooseView, columnState, currentQuery, saveView, savedViewItems],
  )

  const onApplyView = useCallback(
    (id: string) => {
      chooseView(id)
      const view = savedViewItems.find((item) => item.id === id)
      if (!view) return
      setQuickFilterDraft(null)
      setColumnState(view.columns)
      changeQuery(view.query)
    },
    [changeQuery, chooseView, savedViewItems],
  )

  const onDeleteView = useCallback(
    async () => (selectedViewId ? removeView(selectedViewId) : false),
    [removeView, selectedViewId],
  )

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
      onResetTable,
      onActivityFilterChange,
    },
    views: {
      items: savedViewItems,
      selectedId: selectedViewId,
      status: savedViews.status,
      isSaving: savedViews.isSaving,
      changeError: savedViews.changeError,
      canSave: columnState.length > 0,
      onApply: onApplyView,
      onSave: onSaveView,
      onDelete: onDeleteView,
      onRetry: savedViews.retry,
    } satisfies SavedViewControls<ActivitiesSavedView>,
  }
}

export type ActivitiesPageState = ReturnType<typeof useActivitiesPageState>
