import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { yearStartKey } from '../../lib/period'
import { useChosenSavedView } from '../saved-views/useChosenSavedView'
import {
  maxSavedViewNameLength,
  useSavedViews,
  type SavedViewControls,
  type SavedViewScope,
} from '../saved-views/useSavedViews'
import type { GridSavedView, GridStateCodec } from './gridStateCodec'
import type { GridColumnState } from './useGridColumnPreferences'
import { useQuickFilterDraft } from './useQuickFilterDraft'

export type GridPageFilterControls = {
  quickFilter: string
  fromFilter: string
  toFilter: string
  onQuickFilterChange: (value: string) => void
  onFromFilterChange: (value: string) => void
  onToFilterChange: (value: string) => void
  onFilterYearToDate: () => void
  onResetFilters: () => void
  onResetTable: () => void
}

export type GridSavedViewControls<
  TColumnState extends GridColumnState = GridColumnState,
  TExtra = undefined,
> = SavedViewControls<GridSavedView<TColumnState, TExtra>>

/** The page state next to the grid that a saved view also stores, for example a chart selection. */
export interface GridPageExtra<TExtra> {
  /** What the page shows now; undefined while it is not known yet, which blocks saving. */
  value: TExtra | undefined
  /** Whether a saved view's extra state equals the page's, so the view counts as chosen. */
  matches: (saved: TExtra, current: TExtra) => boolean
  /** Shows the extra state of an applied view; it writes its URL parameters into `params`. */
  apply: (saved: TExtra, params: URLSearchParams) => void
}

export interface GridPageStateConfig<
  TColumnState extends GridColumnState,
  TWhere,
  TExtra = undefined,
> {
  codec: GridStateCodec<TColumnState, TExtra>
  /** Names of the URL parameters of the quick filter and the date range. */
  urlParams: { quick: string; from: string; to: string }
  columnStorageKey: string
  savedViewScope: SavedViewScope
  /** Names the grid in the console message when the browser storage fails. */
  storageLabel: string
  buildWhere: (filters: { from: string; to: string; term: string }) => TWhere | null
  /** Whether a saved view is only selected when its columns match the shown columns too. */
  selectViewByColumns: boolean
}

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

function setOrDelete(params: URLSearchParams, key: string, value: string) {
  if (value) params.set(key, value)
  else params.delete(key)
}

/**
 * The URL-backed state of a grid page: quick filter, date range, grid filters and sort, the column
 * layout the page wants and the user's saved views. `config` must not change.
 */
export function useGridPageState<TColumnState extends GridColumnState, TWhere, TExtra = undefined>(
  config: GridPageStateConfig<TColumnState, TWhere, TExtra>,
  extra?: GridPageExtra<TExtra>,
) {
  const { codec, urlParams, columnStorageKey, savedViewScope, storageLabel, buildWhere } = config
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuickFilter = searchParams.get(urlParams.quick) ?? ''
  const fromFilter = searchParams.get(urlParams.from) ?? ''
  const toFilter = searchParams.get(urlParams.to) ?? ''
  const filterModel = useMemo(() => codec.parseFilterModel(searchParams), [codec, searchParams])
  const sortModel = useMemo(() => codec.parseSortModel(searchParams), [codec, searchParams])
  const [columnState, setColumnState] = useState<TColumnState[]>([])
  const [resetTableVersion, setResetTableVersion] = useState(0)
  const savedViews = useSavedViews(savedViewScope, codec.savedView)

  const updateSearchParams = useCallback(
    (update: (params: URLSearchParams) => URLSearchParams) => {
      setSearchParams((current) => update(new URLSearchParams(current)), { replace: true })
    },
    [setSearchParams],
  )

  const commitQuickFilter = useCallback(
    (value: string) =>
      updateSearchParams((params) => {
        setOrDelete(params, urlParams.quick, value)
        return params
      }),
    [updateSearchParams, urlParams.quick],
  )
  const { quickFilter, onQuickFilterChange, showWrittenValue } = useQuickFilterDraft(
    urlQuickFilter,
    commitQuickFilter,
  )

  const where = useMemo(
    () => buildWhere({ from: fromFilter, to: toFilter, term: urlQuickFilter.trim() }),
    [buildWhere, fromFilter, toFilter, urlQuickFilter],
  )

  const { selectedId: selectedSavedViewId, choose: chooseSavedView } = useChosenSavedView(
    savedViews.items,
    (view) =>
      view.filters.quick === quickFilter &&
      view.filters.from === fromFilter &&
      view.filters.to === toFilter &&
      stableStringify(view.filters.grid) === stableStringify(filterModel) &&
      stableStringify(view.sort) === stableStringify(sortModel) &&
      (!config.selectViewByColumns ||
        codec.columns.serialize(view.columns) === codec.columns.serialize(columnState)) &&
      (!extra ||
        view.extra === undefined ||
        extra.value === undefined ||
        extra.matches(view.extra, extra.value)),
  )

  const onFromFilterChange = useCallback(
    (value: string) =>
      updateSearchParams((params) => {
        setOrDelete(params, urlParams.from, value)
        return params
      }),
    [updateSearchParams, urlParams.from],
  )

  const onToFilterChange = useCallback(
    (value: string) =>
      updateSearchParams((params) => {
        setOrDelete(params, urlParams.to, value)
        return params
      }),
    [updateSearchParams, urlParams.to],
  )

  const onFilterYearToDate = useCallback(() => {
    const now = new Date()
    updateSearchParams((params) => {
      params.set(urlParams.from, yearStartKey(now))
      params.delete(urlParams.to)
      return params
    })
  }, [updateSearchParams, urlParams.from, urlParams.to])

  const clearFilterParams = useCallback(
    (params: URLSearchParams) => {
      params.delete(urlParams.quick)
      params.delete(urlParams.from)
      params.delete(urlParams.to)
    },
    [urlParams.from, urlParams.quick, urlParams.to],
  )

  const onResetFilters = useCallback(() => {
    showWrittenValue('')
    updateSearchParams((params) => {
      clearFilterParams(params)
      return codec.applyGridState(params, {}, codec.parseSortModel(params))
    })
  }, [clearFilterParams, codec, showWrittenValue, updateSearchParams])

  const onResetTable = useCallback(() => {
    showWrittenValue('')
    setColumnState([])
    setResetTableVersion((version) => version + 1)
    try {
      window.localStorage.removeItem(columnStorageKey)
    } catch (error) {
      console.error(`Could not reset ${storageLabel} column preferences.`, error)
    }
    updateSearchParams((params) => {
      clearFilterParams(params)
      return codec.applyGridState(params, {}, [])
    })
  }, [
    clearFilterParams,
    codec,
    columnStorageKey,
    showWrittenValue,
    storageLabel,
    updateSearchParams,
  ])

  const onGridStateChange = useCallback(
    (filters: Record<string, unknown>, sort: GridSavedView['sort']) =>
      updateSearchParams((params) => codec.applyGridState(params, filters, sort)),
    [codec, updateSearchParams],
  )

  const { items: savedViewItems, save: saveView, remove: removeView } = savedViews

  const onSaveView = useCallback(
    async (rawName: string) => {
      const name = rawName.trim()
      const duplicateName = savedViewItems.some(
        (view) => view.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
      if (
        !name ||
        name.length > maxSavedViewNameLength ||
        duplicateName ||
        columnState.length === 0
      ) {
        return false
      }

      const savedId = await saveView(name, {
        filters: { quick: quickFilter, from: fromFilter, to: toFilter, grid: filterModel },
        sort: sortModel,
        columns: columnState,
        extra: extra?.value,
      })
      if (savedId) chooseSavedView(savedId)
      return savedId !== null
    },
    [
      chooseSavedView,
      columnState,
      filterModel,
      fromFilter,
      quickFilter,
      saveView,
      savedViewItems,
      sortModel,
      toFilter,
      extra?.value,
    ],
  )

  const onApplySavedView = useCallback(
    (id: string) => {
      chooseSavedView(id)
      const view = savedViewItems.find(({ id: savedViewId }) => savedViewId === id)
      if (!view) return

      showWrittenValue(view.filters.quick)
      updateSearchParams((params) => {
        setOrDelete(params, urlParams.quick, view.filters.quick)
        setOrDelete(params, urlParams.from, view.filters.from)
        setOrDelete(params, urlParams.to, view.filters.to)
        if (extra && view.extra !== undefined) extra.apply(view.extra, params)
        return codec.applyGridState(params, view.filters.grid, view.sort)
      })
      setColumnState(view.columns)
    },
    [
      chooseSavedView,
      codec,
      savedViewItems,
      showWrittenValue,
      updateSearchParams,
      urlParams.from,
      urlParams.quick,
      urlParams.to,
      extra,
    ],
  )

  const onDeleteSavedView = useCallback(
    async () => (selectedSavedViewId ? removeView(selectedSavedViewId) : false),
    [removeView, selectedSavedViewId],
  )

  return {
    where,
    filterModel,
    sortModel,
    columnState,
    resetTableVersion,
    onColumnStateChange: setColumnState,
    onGridStateChange,
    filters: {
      quickFilter,
      fromFilter,
      toFilter,
      onQuickFilterChange,
      onFromFilterChange,
      onToFilterChange,
      onFilterYearToDate,
      onResetFilters,
      onResetTable,
    } satisfies GridPageFilterControls,
    views: {
      items: savedViewItems,
      selectedId: selectedSavedViewId,
      status: savedViews.status,
      isSaving: savedViews.isSaving,
      changeError: savedViews.changeError,
      canSave: columnState.length > 0 && (!extra || extra.value !== undefined),
      onApply: onApplySavedView,
      onSave: onSaveView,
      onDelete: onDeleteSavedView,
      onRetry: savedViews.retry,
    } satisfies GridSavedViewControls<TColumnState, TExtra>,
  }
}
