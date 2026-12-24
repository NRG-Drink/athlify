import type { GridColumnState } from '../ag-grid/useGridColumnPreferences'
import type { PageViewData } from './pageView'
import { stableStringify } from './stableStringify'

/** How a page compares the parts that only it understands. */
export interface PageViewMatching<TFilters, TExtra> {
  /** Makes filters comparable, for example drops ids that no longer exist. */
  normalizeFilters?: (filters: TFilters) => unknown
  extraMatches?: (saved: TExtra, shown: TExtra) => boolean
}

const sameValue = (left: unknown, right: unknown) =>
  stableStringify(left) === stableStringify(right)

function columnsMatch(saved: readonly GridColumnState[], shown: readonly GridColumnState[]) {
  const known = new Set(saved.map(({ colId }) => colId))
  const resizedByHand = new Set(saved.filter(({ flex }) => flex === null).map(({ colId }) => colId))
  const sizedByScreen = new Set(
    shown.filter(({ colId, flex }) => flex && !resizedByHand.has(colId)).map(({ colId }) => colId),
  )
  const comparable = (columns: readonly GridColumnState[]) =>
    columns
      .filter(({ colId }) => known.has(colId))
      .map(({ colId, width, hide, pinned }) => [
        colId,
        sizedByScreen.has(colId) ? null : width,
        hide ?? false,
        pinned ?? null,
      ])
  return sameValue(comparable(saved), comparable(shown))
}

export function pageViewMatches<TFilters, TExtra>(
  saved: PageViewData<TFilters, TExtra>,
  shown: PageViewData<TFilters, TExtra>,
  {
    normalizeFilters = (filters) => filters,
    extraMatches,
  }: PageViewMatching<TFilters, TExtra> = {},
): boolean {
  return (
    sameValue(normalizeFilters(saved.filters), normalizeFilters(shown.filters)) &&
    (saved.sort === undefined || sameValue(saved.sort, shown.sort)) &&
    (!saved.columns?.length ||
      !shown.columns?.length ||
      columnsMatch(saved.columns, shown.columns)) &&
    (saved.extra === undefined ||
      shown.extra === undefined ||
      (extraMatches ?? sameValue)(saved.extra, shown.extra)) &&
    (saved.fullWidth === undefined || saved.fullWidth === shown.fullWidth)
  )
}
