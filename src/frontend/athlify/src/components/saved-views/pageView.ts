import type { GridSortModel } from '../ag-grid/gridStateCodec'
import type { GridColumnState } from '../ag-grid/useGridColumnPreferences'

/** What a saved view stores of a page; an undefined part is not stored or compared. */
export interface PageViewData<
  TFilters,
  TExtra = undefined,
  TColumnState extends GridColumnState = GridColumnState,
> {
  /** What the page shows: its filters, range and grouping. */
  filters: TFilters
  /** The table sort; an empty list is the page's default sort. */
  sort?: GridSortModel
  /** Order, width, visibility and pin of the table columns. */
  columns?: TColumnState[]
  /** Page-specific display settings, for example a chart selection. */
  extra?: TExtra
  /** Whether the table uses the full screen width. */
  fullWidth?: boolean
}

/** Reads and writes one part of a stored payload. */
export interface ValueCodec<TValue> {
  /** The value of a stored form, or undefined when it is missing or damaged. */
  parse: (raw: unknown) => TValue | undefined
  serialize: (value: TValue) => unknown
}
