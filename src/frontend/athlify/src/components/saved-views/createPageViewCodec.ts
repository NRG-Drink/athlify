import type { GridSortModel } from '../ag-grid/gridStateCodec'
import type { GridColumnState } from '../ag-grid/useGridColumnPreferences'
import type { PageViewData, ValueCodec } from './pageView'
import type { SavedViewCodec } from './useSavedViews'

export interface PageViewCodecConfig<TFilters, TExtra, TColumnState extends GridColumnState> {
  /** Version of the payload this page writes. */
  version: number
  filters: ValueCodec<TFilters>
  parseColumns: (raw: unknown) => TColumnState[]
  parseSort: (raw: unknown) => GridSortModel
  extra?: ValueCodec<TExtra>
  /** Readers of older payloads, by version. */
  legacy?: Readonly<
    Record<number, (data: unknown) => PageViewData<TFilters, TExtra, TColumnState> | null>
  >
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** The saved-view payload that every page writes: `filters`, `sort`, `columns` and `extra`. */
export function createPageViewCodec<
  TFilters,
  TExtra = undefined,
  TColumnState extends GridColumnState = GridColumnState,
>({
  version,
  filters,
  parseColumns,
  parseSort,
  extra,
  legacy = {},
}: PageViewCodecConfig<TFilters, TExtra, TColumnState>): SavedViewCodec<
  PageViewData<TFilters, TExtra, TColumnState>
> {
  return {
    version,
    parse: (data, storedVersion) => {
      if (storedVersion !== version) return legacy[storedVersion]?.(data) ?? null
      if (!isRecord(data)) return null
      const parsedFilters = filters.parse(data.filters)
      if (parsedFilters === undefined) return null
      const columns = parseColumns(data.columns)
      return {
        filters: parsedFilters,
        sort: Array.isArray(data.sort) ? parseSort(data.sort) : undefined,
        columns: columns.length > 0 ? columns : undefined,
        extra: extra?.parse(data.extra),
        fullWidth: typeof data.fullWidth === 'boolean' ? data.fullWidth : undefined,
      }
    },
    serialize: ({ filters: shownFilters, sort, columns, extra: shownExtra, fullWidth }) => ({
      filters: filters.serialize(shownFilters),
      ...(sort !== undefined && { sort }),
      ...(columns !== undefined && { columns }),
      ...(extra && shownExtra !== undefined && { extra: extra.serialize(shownExtra) }),
      ...(fullWidth !== undefined && { fullWidth }),
    }),
  }
}
