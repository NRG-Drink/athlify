import type { GridColumnState } from '../../components/ag-grid/useGridColumnPreferences'
import { createPageViewCodec } from '../../components/saved-views/createPageViewCodec'
import type { PageViewData, ValueCodec } from '../../components/saved-views/pageView'
import type { StoredSavedView } from '../../components/saved-views/useSavedViews'
import { parseGrouping } from '../../lib/aggregate'
import { parseCompareMode } from '../../lib/compareRange'
import { periods, type Period } from '../../lib/period'
import { parseSortListValue } from '../../lib/sort'
import { parseDashboardExtraValue, type DashboardViewExtra } from './dashboardPreferences'
import { dashboardColumnIds, parseDashboardColumnStateValue } from './dashboardTableColumns'
import {
  canonicalDashboardSort,
  parseDashboardLayout,
  readDashboardUrl,
  type DashboardViewFilters,
} from './dashboardUrlFormat'

export type DashboardViewData = PageViewData<
  DashboardViewFilters,
  DashboardViewExtra,
  GridColumnState
>

/** A saved preset: a name with filters, table sort, columns, charts and table width. */
export type DashboardView = StoredSavedView<DashboardViewData>

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const stringList = (raw: unknown): string[] =>
  Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []

const filtersCodec: ValueCodec<DashboardViewFilters> = {
  parse: (raw) => {
    if (!isRecord(raw)) return undefined
    const { period, from, to, grouping, typeIds, tagIds, compare, layout } = raw
    const knownPeriod = periods.includes(period as Period) ? (period as Period) : undefined
    const range = typeof from === 'string' && typeof to === 'string' ? { from, to } : undefined
    if (!knownPeriod && !range) return undefined
    return {
      ...(knownPeriod ? { period: knownPeriod } : range),
      grouping: parseGrouping(typeof grouping === 'string' ? grouping : null),
      typeIds: stringList(typeIds),
      tagIds: stringList(tagIds),
      compare: parseCompareMode(typeof compare === 'string' ? compare : null),
      layout: parseDashboardLayout(layout),
    }
  },
  serialize: (filters) => filters,
}

const extraCodec: ValueCodec<DashboardViewExtra> = {
  parse: (raw) => (isRecord(raw) ? parseDashboardExtraValue(raw) : undefined),
  serialize: (extra) => extra,
}

/** Version 1 stored only the URL parameters of the filters. */
function readSearchPayload(data: unknown): DashboardViewData | null {
  if (!isRecord(data) || typeof data.search !== 'string') return null
  return { filters: readDashboardUrl(new URLSearchParams(data.search), new Date()).filters }
}

export const dashboardViewCodec = createPageViewCodec<
  DashboardViewFilters,
  DashboardViewExtra,
  GridColumnState
>({
  version: 2,
  filters: filtersCodec,
  parseColumns: parseDashboardColumnStateValue,
  parseSort: (raw) => canonicalDashboardSort(parseSortListValue(raw, dashboardColumnIds)),
  extra: extraCodec,
  legacy: { 1: readSearchPayload },
})
