import type { GridFilters, GridSortModel } from './gridStateCodec'

/** The parts of a grid page's state that a change writes into the URL; the others stay. */
export type GridUrlChange = Partial<GridFilters> & { sort?: GridSortModel }

/** How a grid page keeps its filters and sort in the URL. */
export interface GridUrlFormat {
  read: (params: URLSearchParams) => { filters: GridFilters; sort: GridSortModel }
  /** A copy of `params` with the change written and unrelated parameters kept. */
  write: (params: URLSearchParams, change: GridUrlChange) => URLSearchParams
}
