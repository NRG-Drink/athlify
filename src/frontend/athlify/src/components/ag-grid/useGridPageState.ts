import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_FROM } from '../../lib/period'
import { updateRememberedSearch, useRememberedSearch } from '../useRememberedSearch'
import { pageViewMatches } from '../saved-views/pageViewMatches'
import { usePageViews } from '../saved-views/usePageViews'
import type {
  SavedViewCodec,
  SavedViewControls,
  SavedViewScope,
} from '../saved-views/useSavedViews'
import { LEGACY_JSON_PARAMS } from './flatFilterParams'
import type { GridFilters, GridSavedView, GridSavedViewData, GridSortModel } from './gridStateCodec'
import type { GridUrlChange, GridUrlFormat } from './gridUrlFormat'
import {
  withColumnPinned,
  withColumnVisible,
  type ColumnPin,
  type GridColumnState,
} from './useGridColumnPreferences'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'
import { useQuickFilterDraft } from './useQuickFilterDraft'

export type GridPageFilterControls = {
  quickFilter: string
  fromFilter: string
  toFilter: string
  /** The ids of the grid columns that are filtered. */
  columnFilterIds: readonly string[]
  onRemoveColumnFilter: (columnId: string) => void
  onQuickFilterChange: (value: string) => void
  onFromFilterChange: (value: string) => void
  onToFilterChange: (value: string) => void
  onResetFilters: () => void
  /** Like the reset, but with the whole time range instead of the default one. */
  onShowAll: () => void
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
    (update: (params: URLSearchParams) => URLSearchParams, { flushSync = false } = {}) => {
      setSearchParams((current) => update(new URLSearchParams(current)), {
        replace: true,
        flushSync,
      })
    },
    [setSearchParams],
  )

  const writeUrl = useCallback(
    (change: GridUrlChange, options?: { flushSync?: boolean }) =>
      updateSearchParams((params) => url.write(params, change), options),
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
  const onRemoveColumnFilter = useCallback(
    (columnId: string) => {
      const grid = Object.fromEntries(Object.entries(filterModel).filter(([id]) => id !== columnId))
      writeUrl({ grid })
    },
    [filterModel, writeUrl],
  )
  const onColumnVisibleChange = useCallback((columnId: string, visible: boolean) => {
    setColumnState((current) => withColumnVisible(current, columnId, visible))
  }, [])
  const onColumnPinChange = useCallback((columnId: string, pin: ColumnPin) => {
    setColumnState((current) => withColumnPinned(current, columnId, pin))
  }, [])

  useEffect(() => {
    if (!Object.values(LEGACY_JSON_PARAMS).some((name) => searchParams.has(name))) return
    updateSearchParams((params) => {
      const { filters, sort } = url.read(params)
      return url.write(params, { grid: filters.grid, sort })
    })
  }, [searchParams, updateSearchParams, url])

  const onResetFilters = useCallback(() => {
    showWrittenValue('')
    writeUrl({ quick: '', from: DEFAULT_FROM, to: '', grid: {} })
  }, [showWrittenValue, writeUrl])
  const onShowAll = useCallback(() => {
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
      return url.write(params, { quick: '', from: DEFAULT_FROM, to: '', grid: {}, sort: [] })
    })
  }, [columnStorageKey, extra, showWrittenValue, storageLabel, updateSearchParams, url])

  const onGridStateChange = useCallback(
    (grid: Record<string, unknown>, sort: GridSortModel, options?: { flushSync?: boolean }) =>
      writeUrl({ grid, sort }, options),
    [writeUrl],
  )

  const applyView = useCallback(
    (view: GridSavedViewData<TColumnState, TExtra>) => {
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

  const narrowed =
    urlQuickFilter.trim() !== '' ||
    Object.keys(filterModel).length > 0 ||
    toFilter !== '' ||
    (fromFilter !== '' && fromFilter !== DEFAULT_FROM)

  return {
    where,
    /** Whether anything but the default time range narrows the rows. */
    narrowed,
    filterModel,
    sortModel,
    columnState,
    resetTableVersion,
    onColumnStateChange: setColumnState,
    onColumnVisibleChange,
    onColumnPinChange,
    onGridStateChange,
    filters: {
      quickFilter,
      fromFilter,
      toFilter,
      columnFilterIds: Object.keys(filterModel),
      onRemoveColumnFilter,
      onQuickFilterChange,
      onFromFilterChange,
      onToFilterChange,
      onResetFilters,
      onShowAll,
    } satisfies GridPageFilterControls,
    views,
  }
}
