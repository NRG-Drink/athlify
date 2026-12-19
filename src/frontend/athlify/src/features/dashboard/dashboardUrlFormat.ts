import { stableStringify } from '../../components/saved-views/stableStringify'
import { parseGrouping, type Grouping } from '../../lib/aggregate'
import {
  parseCompareMode,
  resolveCompareRange,
  type CompareMode,
  type ResolvedCompare,
} from '../../lib/compareRange'
import {
  ALL_SINCE,
  defaultDateRange,
  parseDateRange,
  parsePeriod,
  periods,
  validateDateRange,
  type DateRange,
  type Period,
} from '../../lib/period'
import { appendSortList, parseSortList, SORT_PARAM, type SortList } from '../../lib/sort'
import { parseActivityFilters, type ActivityFilters } from '../activities/activityFilters'
import { dashboardColumnIds } from './dashboardTableColumns'

export const DASHBOARD_FROM_PARAM = 'from'
export const DASHBOARD_TO_PARAM = 'to'
export const DASHBOARD_PERIOD_PARAM = 'period'
export const DASHBOARD_GROUPING_PARAM = 'group'
export const DASHBOARD_COMPARE_PARAM = 'compare'
export const DASHBOARD_LAYOUT_PARAM = 'layout'
export const DASHBOARD_TYPE_PARAM = 'type'
export const DASHBOARD_TAG_PARAM = 'tag'

/** How the Dashboard arranges its ranges: side by side as columns, or stacked as rows. */
export const dashboardLayouts = ['columns', 'rows'] as const

export type DashboardLayout = (typeof dashboardLayouts)[number]

export function parseDashboardLayout(raw: unknown): DashboardLayout {
  return dashboardLayouts.find((layout) => layout === raw) ?? 'columns'
}

/** The table sort while the URL and a preset name none. */
export const defaultDashboardSort: SortList = [{ colId: 'period', sort: 'desc' }]

/** The default order is kept as an empty list, so it stays out of links and presets. */
export function canonicalDashboardSort(sort: SortList): SortList {
  return stableStringify(sort) === stableStringify(defaultDashboardSort) ? [] : sort
}

/** The Dashboard's filters as a saved preset holds them. */
export interface DashboardViewFilters {
  period?: Period
  /** Set together with `to` when `period` is not; either may be a relative date such as `now-7d`. */
  from?: string
  to?: string
  grouping: Grouping
  typeIds: string[]
  tagIds: string[]
  compare?: CompareMode
  layout: DashboardLayout
}

/** Everything the URL says about the Dashboard. */
export interface DashboardUrlState {
  /** The range as absolute dates, with any relative date resolved against today. */
  range: DateRange
  /** The range as stored in the URL, where a bound may be a relative date. */
  rangeInput: DateRange
  /** Only the activity type and tag filters apply to the dashboard. */
  activityFilters: ActivityFilters
  compare: ResolvedCompare | undefined
  filters: DashboardViewFilters
  sort: SortList
}

export function readDashboardUrl(params: URLSearchParams, today: Date): DashboardUrlState {
  const periodParam = params.get(DASHBOARD_PERIOD_PARAM)
  const period = periods.includes(periodParam as Period)
    ? parsePeriod(periodParam, '42d')
    : undefined
  const range = parseDateRange(
    params.get(DASHBOARD_FROM_PARAM),
    params.get(DASHBOARD_TO_PARAM),
    defaultDateRange(today),
    today,
    period,
  )
  const rawFrom = params.get(DASHBOARD_FROM_PARAM) ?? ''
  const rawTo = params.get(DASHBOARD_TO_PARAM) ?? ''
  const rangeInput = validateDateRange(rawFrom, rawTo, today).valid
    ? { from: rawFrom, to: rawTo }
    : range
  const { typeIds, tagIds } = parseActivityFilters(params)
  const compareMode = parseCompareMode(params.get(DASHBOARD_COMPARE_PARAM))
  const compare = compareMode
    ? resolveCompareRange({
        mode: compareMode,
        main: range,
        mainUnbounded: range.from === ALL_SINCE,
      })
    : undefined

  return {
    range,
    rangeInput,
    activityFilters: { typeIds, tagIds },
    compare,
    filters: {
      ...(period ? { period } : { from: rangeInput.from, to: rangeInput.to }),
      grouping: parseGrouping(params.get(DASHBOARD_GROUPING_PARAM)),
      typeIds: typeIds ?? [],
      tagIds: tagIds ?? [],
      compare: compare?.mode,
      layout: parseDashboardLayout(params.get(DASHBOARD_LAYOUT_PARAM)),
    },
    sort: canonicalDashboardSort(parseSortList(params, dashboardColumnIds)),
  }
}

/** Returns a copy of `params` with the filters and sort written and unrelated parameters kept. */
export function writeDashboardUrl(
  params: URLSearchParams,
  { period, from, to, grouping, typeIds, tagIds, compare, layout }: DashboardViewFilters,
  sort: SortList,
): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const key of [
    DASHBOARD_PERIOD_PARAM,
    DASHBOARD_FROM_PARAM,
    DASHBOARD_TO_PARAM,
    DASHBOARD_GROUPING_PARAM,
    DASHBOARD_TYPE_PARAM,
    DASHBOARD_TAG_PARAM,
    DASHBOARD_COMPARE_PARAM,
    DASHBOARD_LAYOUT_PARAM,
    SORT_PARAM,
  ]) {
    next.delete(key)
  }
  if (period) next.set(DASHBOARD_PERIOD_PARAM, period)
  else {
    next.set(DASHBOARD_FROM_PARAM, from ?? '')
    next.set(DASHBOARD_TO_PARAM, to ?? '')
  }
  next.set(DASHBOARD_GROUPING_PARAM, grouping)
  for (const id of typeIds) next.append(DASHBOARD_TYPE_PARAM, id)
  for (const id of tagIds) next.append(DASHBOARD_TAG_PARAM, id)
  if (compare) next.set(DASHBOARD_COMPARE_PARAM, compare)
  if (layout === 'rows') next.set(DASHBOARD_LAYOUT_PARAM, layout)
  appendSortList(next, canonicalDashboardSort(sort))
  return next
}
