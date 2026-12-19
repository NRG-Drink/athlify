import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { updateRememberedSearch, useRememberedSearch } from '../useRememberedSearch'
import { yearStartKey } from '../../lib/period'
import { pageViewMatches } from '../saved-views/pageViewMatches'
import { usePageViews } from '../saved-views/usePageViews'
import type {
  SavedViewCodec,
  SavedViewControls,
  SavedViewScope,
} from '../saved-views/useSavedViews'
import type { GridFilters, GridSavedView, GridSavedViewData, GridSortModel } from './gridStateCodec'
import type { GridUrlChange, GridUrlFormat } from './gridUrlFormat'
import type { GridColumnState } from './useGridColumnPreferences'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'
import { useQuickFilterDraft } from './useQuickFilterDraft'

export type GridPageFilterControls = {
  quickFilter: string
  fromFilter: string
  toFilter: string
  /** The ids of the grid columns that are filtered. */
  columnFilterIds: readonly string[]
  onRemoveColumnFilter: (columnId: string) => void
  onClearPeriod: () => void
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
  /** Returns the extra state to its defaults; it may remove its URL parameters from `params`. */
  reset: (params: URLSearchParams) => void
}

export interface GridPageStateConfig<
  TColumnState extends GridColumnState,
  TWhere,
  TExtra = undefined,
> {
  url: GridUrlFormat
  savedView: SavedViewCodec<GridSavedViewData<TColumnState, TExtra>>
  columnStorageKey: string
  /** Where the page remembers its URL filters in the browser. */
  searchStorageKey: string
  /** URL parameters that are not remembered, such as the id of an open dialog. */
  ignoredSearchParams?: readonly string[]
  /** Where the page remembers the chosen saved view in the browser. */
  viewStorageKey: string
  savedViewScope: SavedViewScope
  /** Names the grid in the console message when the browser storage fails. */
  storageLabel: string
  /** Key of the page for its remembered full-width choice; the toolbar's namespace. */
  widthKey: string
  /** The server filter of the range and the quick filter, for pages that build it here. */
  buildWhere?: (filters: { from: string; to: string; term: string }) => TWhere | null
  /** The range of "this year"; by default it stays open towards the future. */
  yearToDate?: (now: Date) => { from: string; to: string }
}

const keepGridFilters = (model: Record<string, unknown>) => model

const openYearToDate = (now: Date) => ({ from: yearStartKey(now), to: '' })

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
    url,
    savedView,
    columnStorageKey,
    searchStorageKey,
    ignoredSearchParams,
    viewStorageKey,
    savedViewScope,
    storageLabel,
    buildWhere,
    widthKey,
    yearToDate = openYearToDate,
  } = config
  useRememberedSearch(searchStorageKey, ignoredSearchParams)
  const [fullWidth, setFullWidth] = usePageFullWidth(widthKey)
  const [searchParams, setSearchParams] = useSearchParams()
  const shownUrl = useMemo(() => url.read(searchParams), [url, searchParams])
  const { quick: urlQuickFilter, from: fromFilter, to: toFilter } = shownUrl.filters
  const filterModel = useMemo(
    () => pruneGridFilters(shownUrl.filters.grid),
    [pruneGridFilters, shownUrl],
  )
  const sortModel = shownUrl.sort
  const [columnState, setColumnState] = useState<TColumnState[]>([])
  const [resetTableVersion, setResetTableVersion] = useState(0)

  const updateSearchParams = useCallback(
    (update: (params: URLSearchParams) => URLSearchParams) => {
      setSearchParams((current) => update(new URLSearchParams(current)), { replace: true })
    },
    [setSearchParams],
  )

  const writeUrl = useCallback(
    (change: GridUrlChange) => updateSearchParams((params) => url.write(params, change)),
    [updateSearchParams, url],
  )
  const commitQuickFilter = useCallback((quick: string) => writeUrl({ quick }), [writeUrl])
  const flushQuickFilter = useCallback(
    (quick: string) =>
      updateRememberedSearch(searchStorageKey, (params) => url.write(params, { quick })),
    [searchStorageKey, url],
  )
  const { quickFilter, onQuickFilterChange, showWrittenValue } = useQuickFilterDraft(
    urlQuickFilter,
    commitQuickFilter,
    flushQuickFilter,
  )

  const where = useMemo(
    () => buildWhere?.({ from: fromFilter, to: toFilter, term: urlQuickFilter.trim() }) ?? null,
    [buildWhere, fromFilter, toFilter, urlQuickFilter],
  )

  const onFromFilterChange = useCallback((from: string) => writeUrl({ from }), [writeUrl])
  const onToFilterChange = useCallback((to: string) => writeUrl({ to }), [writeUrl])
  const onFilterYearToDate = useCallback(
    () => writeUrl(yearToDate(new Date())),
    [writeUrl, yearToDate],
  )
  const onClearPeriod = useCallback(() => writeUrl({ from: '', to: '' }), [writeUrl])
  const onRemoveColumnFilter = useCallback(
    (columnId: string) => {
      const grid = Object.fromEntries(Object.entries(filterModel).filter(([id]) => id !== columnId))
      writeUrl({ grid })
    },
    [filterModel, writeUrl],
  )
  const onColumnVisibleChange = useCallback((columnId: string, visible: boolean) => {
    setColumnState((current) =>
      current.map((column) => (column.colId === columnId ? { ...column, hide: !visible } : column)),
    )
  }, [])

  const onResetFilters = useCallback(() => {
    showWrittenValue('')
    writeUrl({ quick: '', from: '', to: '', grid: {} })
  }, [showWrittenValue, writeUrl])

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
      extra?.reset(params)
      return url.write(params, { quick: '', from: '', to: '', grid: {}, sort: [] })
    })
  }, [columnStorageKey, extra, showWrittenValue, storageLabel, updateSearchParams, url])

  const onGridStateChange = useCallback(
    (grid: Record<string, unknown>, sort: GridSortModel) => writeUrl({ grid, sort }),
    [writeUrl],
  )

  const applyView = useCallback(
    (view: GridSavedView<TColumnState, TExtra>) => {
      showWrittenValue(view.filters.quick)
      updateSearchParams((params) => {
        if (extra && view.extra !== undefined) extra.apply(view.extra, params)
        return url.write(params, {
          ...view.filters,
          grid: pruneGridFilters(view.filters.grid),
          sort: view.sort,
        })
      })
      if (view.columns) setColumnState(view.columns)
      if (view.fullWidth !== undefined) setFullWidth(view.fullWidth)
    },
    [extra, pruneGridFilters, setFullWidth, showWrittenValue, updateSearchParams, url],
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
    codec: savedView,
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
    onColumnVisibleChange,
    onGridStateChange,
    filters: {
      quickFilter,
      fromFilter,
      toFilter,
      columnFilterIds: Object.keys(filterModel),
      onRemoveColumnFilter,
      onClearPeriod,
      onQuickFilterChange,
      onFromFilterChange,
      onToFilterChange,
      onFilterYearToDate,
      onResetFilters,
    } satisfies GridPageFilterControls,
    views,
  }
}
