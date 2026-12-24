import type { SortModelItem } from 'ag-grid-community'
import {
  appendSortList,
  parseSortList,
  parseSortListValue,
  SORT_PARAM,
  type SortList,
} from '../../lib/sort'
import { createPageViewCodec } from '../saved-views/createPageViewCodec'
import type { PageViewData, ValueCodec } from '../saved-views/pageView'
import type { StoredSavedView } from '../saved-views/useSavedViews'
import { LEGACY_JSON_PARAMS, readFlatFilters, writeFlatFilters } from './flatFilterParams'
import type { GridColumnState } from './useGridColumnPreferences'
import { isRecord, parseJson } from '../../lib/json'

export type GridFilterModel = Record<string, unknown>
export type GridSortModel = SortModelItem[]

/** The filters of a grid page as its saved views store them. */
export interface GridFilters {
  quick: string
  from: string
  to: string
  grid: GridFilterModel
}

/** A grid's saved view as stored; `extra` is the page's own state beside the grid. */
export type GridSavedViewData<
  TColumnState extends GridColumnState = GridColumnState,
  TExtra = undefined,
> = PageViewData<GridFilters, TExtra, TColumnState>

/** A named combination of filters, sort and columns that the user keeps on the server. */
export type GridSavedView<
  TColumnState extends GridColumnState = GridColumnState,
  TExtra = undefined,
> = StoredSavedView<GridSavedViewData<TColumnState, TExtra>>

/** Version of the saved-view payload that the grids write. */
export const gridSavedViewVersion = 1

export interface GridStateConfig {
  columnIds: readonly string[]
  filterColumnIds: readonly string[]
  sortableColumnIds: readonly string[]
  /** URL prefix of the flattened filter model, for example `filter.name.type`. */
  filterPrefix?: string
  /** Filter model keys whose value is always a list, even when the URL holds a single entry. */
  listLeaves?: readonly string[]
  /** Fixes up a filter model read from flattened URL entries, for example turns numbers from text. */
  normalizeFilterModel?: (model: GridFilterModel) => GridFilterModel
  /** Fixes up the column state after it was read, for example pins a column. */
  normalizeColumnState?: (columns: GridColumnState[]) => GridColumnState[]
}

export function createColumnStateCodec<TColumnState extends GridColumnState = GridColumnState>(
  columnIds: readonly string[],
  normalize: (columns: TColumnState[]) => TColumnState[] = (columns) => columns,
  /** Stored column ids that were renamed, mapped to their current id. */
  renamedColumns: Readonly<Record<string, string>> = {},
) {
  const parseValue = (parsed: unknown): TColumnState[] => {
    if (!Array.isArray(parsed)) return []
    const columns = parsed.flatMap((item): TColumnState[] => {
      if (!isRecord(item) || typeof item.colId !== 'string') return []
      const colId = renamedColumns[item.colId] ?? item.colId
      if (!columnIds.includes(colId)) return []
      const state: GridColumnState = { colId, width: 100 }
      if (typeof item.width === 'number' && Number.isFinite(item.width) && item.width > 0) {
        state.width = item.width
      }
      if (typeof item.hide === 'boolean') state.hide = item.hide
      if (item.pinned === 'left' || item.pinned === 'right' || item.pinned === null) {
        state.pinned = item.pinned
      }
      if (item.flex === null || (typeof item.flex === 'number' && item.flex > 0)) {
        state.flex = item.flex
      }
      return [state as TColumnState]
    })
    return normalize(columns)
  }

  const parse = (raw: string | null): TColumnState[] => parseValue(parseJson(raw))

  const serialize = (columns: TColumnState[]): string =>
    JSON.stringify(
      columns
        .filter(({ colId }) => columnIds.includes(colId))
        .map(({ colId, width, hide, pinned, flex }) => ({ colId, width, hide, pinned, flex })),
    )

  return { parse, parseValue, serialize }
}

export function createGridFiltersCodec(
  parseGrid: (raw: unknown) => GridFilterModel,
): ValueCodec<GridFilters> {
  return {
    parse: (raw) =>
      isRecord(raw) &&
      typeof raw.quick === 'string' &&
      typeof raw.from === 'string' &&
      typeof raw.to === 'string'
        ? { quick: raw.quick, from: raw.from, to: raw.to, grid: parseGrid(raw.grid) }
        : undefined,
    serialize: (filters) => filters,
  }
}

/** Reads and writes the filter model, sort model, column state and saved-view payload of one grid. */
export function createGridStateCodec<
  TColumnState extends GridColumnState = GridColumnState,
  TExtra = undefined,
>({
  columnIds,
  filterColumnIds,
  sortableColumnIds,
  filterPrefix = 'filter.',
  listLeaves = [],
  normalizeFilterModel = (model) => model,
  normalizeColumnState,
  extra,
}: GridStateConfig & { extra?: ValueCodec<TExtra> }) {
  const columns = createColumnStateCodec<TColumnState>(
    columnIds,
    normalizeColumnState as ((columns: TColumnState[]) => TColumnState[]) | undefined,
  )

  const parseFilterModelValue = (parsed: unknown): GridFilterModel => {
    if (!isRecord(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([column, model]) => filterColumnIds.includes(column) && isRecord(model),
      ),
    )
  }

  const parseFilterModel = (params: URLSearchParams): GridFilterModel => {
    const flat = readFlatFilters(params, filterPrefix, filterColumnIds, listLeaves)
    return parseFilterModelValue(
      flat ? normalizeFilterModel(flat) : parseJson(params.get(LEGACY_JSON_PARAMS.filters)),
    )
  }

  const parseSortModelValue = (parsed: unknown): GridSortModel =>
    parseSortListValue(parsed, sortableColumnIds)

  const parseSortModel = (params: URLSearchParams): GridSortModel =>
    params.has(SORT_PARAM)
      ? parseSortList(params, sortableColumnIds)
      : parseSortModelValue(parseJson(params.get(LEGACY_JSON_PARAMS.sort)))

  const applyGridState = (
    params: URLSearchParams,
    filterModel: GridFilterModel,
    sortModel: GridSortModel,
  ): URLSearchParams => {
    const next = new URLSearchParams(params)
    for (const key of [LEGACY_JSON_PARAMS.filters, LEGACY_JSON_PARAMS.sort, SORT_PARAM]) {
      next.delete(key)
    }
    writeFlatFilters(next, filterPrefix, filterModel)
    appendSortList(next, sortModel as SortList)
    return next
  }

  const savedView = createPageViewCodec<GridFilters, TExtra, TColumnState>({
    version: gridSavedViewVersion,
    filters: createGridFiltersCodec(parseFilterModelValue),
    parseColumns: columns.parseValue,
    parseSort: parseSortModelValue,
    extra,
  })

  return {
    columns,
    parseFilterModel,
    parseFilterModelValue,
    parseSortModel,
    parseSortModelValue,
    applyGridState,
    savedView,
  }
}

export type GridStateCodec<
  TColumnState extends GridColumnState = GridColumnState,
  TExtra = undefined,
> = ReturnType<typeof createGridStateCodec<TColumnState, TExtra>>
