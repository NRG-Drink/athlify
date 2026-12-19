import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { updateRememberedSearch, useRememberedSearch } from '../useRememberedSearch'
import { yearStartKey } from '../../lib/period'
import { pageViewMatches } from '../saved-views/pageViewMatches'
import { usePageViews } from '../saved-views/usePageViews'
import type { SavedViewControls, SavedViewScope } from '../saved-views/useSavedViews'
import type { GridFilters, GridSavedView, GridSortModel, GridStateCodec } from './gridStateCodec'
import type { GridColumnState } from './useGridColumnPreferences'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'
import { useQuickFilterDraft } from './useQuickFilterDraft'

export type GridPageFilterControls = {
  quickFilter: string
  fromFilter: string
  toFilter: string
  /** How many grid columns are filtered. */
  columnFilterCount: number
  onQuickFilterChange: (value: string) => void
  onFromFilterChange: (value: string) => void
  onToFilterChange: (value: string) => void
  onFilterYearToDate: () => void
  onResetFilters: () => void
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
  /** Where the page remembers its URL filters in the browser. */
  searchStorageKey: string
  /** Where the page remembers the chosen saved view in the browser. */
  viewStorageKey: string
  savedViewScope: SavedViewScope
  /** Names the grid in the console message when the browser storage fails. */
  storageLabel: string
  /** Key of the page for its remembered full-width choice; the toolbar's namespace. */
  widthKey: string
  buildWhere: (filters: { from: string; to: string; term: string }) => TWhere | null
}

function setOrDelete(params: URLSearchParams, key: string, value: string) {
  if (value) params.set(key, value)
  else params.delete(key)
}

const keepGridFilters = (model: Record<string, unknown>) => model

/**
 * The URL-backed state of a grid page: quick filter, date range, grid filters and sort, the column
 * layout the page wants and the user's saved views. `config` must not change. `pruneGridFilters`
 * removes filter values that no longer exist.
 */
export function useGridPageState<TColumnState extends GridColumnState, TWhere, TExtra = undefined>(
  config: GridPageStateConfig<TColumnState, TWhere, TExtra>,
  extra?: GridPageExtra<TExtra>,
  pruneGridFilters: (model: Record<string, unknown>) => Record<string, unknown> = keepGridFilters,
) {
  const {
    codec,
    urlParams,
    columnStorageKey,
    searchStorageKey,
    viewStorageKey,
    savedViewScope,
    storageLabel,
    buildWhere,
    widthKey,
  } = config
  useRememberedSearch(searchStorageKey)
  const [fullWidth, setFullWidth] = usePageFullWidth(widthKey)
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuickFilter = searchParams.get(urlParams.quick) ?? ''
  const fromFilter = searchParams.get(urlParams.from) ?? ''
  const toFilter = searchParams.get(urlParams.to) ?? ''
  const filterModel = useMemo(
    () => pruneGridFilters(codec.parseFilterModel(searchParams)),
    [codec, pruneGridFilters, searchParams],
  )
  const sortModel = useMemo(() => codec.parseSortModel(searchParams), [codec, searchParams])
  const [columnState, setColumnState] = useState<TColumnState[]>([])
  const [resetTableVersion, setResetTableVersion] = useState(0)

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
  const flushQuickFilter = useCallback(
    (value: string) =>
      updateRememberedSearch(searchStorageKey, (params) => {
        setOrDelete(params, urlParams.quick, value)
        return params
      }),
    [searchStorageKey, urlParams.quick],
  )
  const { quickFilter, onQuickFilterChange, showWrittenValue } = useQuickFilterDraft(
    urlQuickFilter,
    commitQuickFilter,
    flushQuickFilter,
  )

  const where = useMemo(
    () => buildWhere({ from: fromFilter, to: toFilter, term: urlQuickFilter.trim() }),
    [buildWhere, fromFilter, toFilter, urlQuickFilter],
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
    (filters: Record<string, unknown>, sort: GridSortModel) =>
      updateSearchParams((params) => codec.applyGridState(params, filters, sort)),
    [codec, updateSearchParams],
  )

  const applyView = useCallback(
    (view: GridSavedView<TColumnState, TExtra>) => {
      showWrittenValue(view.filters.quick)
      updateSearchParams((params) => {
        setOrDelete(params, urlParams.quick, view.filters.quick)
        setOrDelete(params, urlParams.from, view.filters.from)
        setOrDelete(params, urlParams.to, view.filters.to)
        if (extra && view.extra !== undefined) extra.apply(view.extra, params)
        return codec.applyGridState(
          params,
          pruneGridFilters(view.filters.grid),
          view.sort ?? codec.parseSortModel(params),
        )
      })
      if (view.columns) setColumnState(view.columns)
      if (view.fullWidth !== undefined) setFullWidth(view.fullWidth)
    },
    [
      codec,
      extra,
      pruneGridFilters,
      setFullWidth,
      showWrittenValue,
      updateSearchParams,
      urlParams.from,
      urlParams.quick,
      urlParams.to,
    ],
  )

  const extraValue = extra?.value
  const shownView = useMemo(
    () => ({
      filters: { quick: quickFilter, from: fromFilter, to: toFilter, grid: filterModel },
      sort: sortModel,
      columns: columnState,
      extra: extraValue,
      fullWidth,
    }),
    [columnState, extraValue, filterModel, fromFilter, fullWidth, quickFilter, sortModel, toFilter],
  )

  const viewMatches = useCallback(
    (view: GridSavedView<TColumnState, TExtra>) =>
      pageViewMatches<GridFilters, TExtra>(view, shownView, {
        normalizeFilters: ({ quick, from, to, grid }) => ({
          quick: quick.trim(),
          from,
          to,
          grid: pruneGridFilters(grid),
        }),
        extraMatches: extra?.matches,
      }),
    [extra, pruneGridFilters, shownView],
  )

  const complete = columnState.length > 0 && (!extra || extraValue !== undefined)

  const views = usePageViews({
    scope: savedViewScope,
    codec: codec.savedView,
    storageKey: viewStorageKey,
    current: complete ? shownView : undefined,
    matches: viewMatches,
    apply: applyView,
    reset: onResetTable,
  })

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
      columnFilterCount: Object.keys(filterModel).length,
      onQuickFilterChange,
      onFromFilterChange,
      onToFilterChange,
      onFilterYearToDate,
      onResetFilters,
    } satisfies GridPageFilterControls,
    views,
  }
}
