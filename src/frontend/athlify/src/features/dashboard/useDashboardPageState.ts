import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useRememberedSearch } from '../../components/useRememberedSearch'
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
  localDateKey,
  parseDateRange,
  periods,
  validateDateRange,
  type DateRange,
  type Period,
} from '../../lib/period'
import { parsePeriod } from '../../lib/period'
import {
  parseActivityFilters,
  type ActivityFilters,
  type ActivityType,
} from '../activities/activityFilters'

export const DASHBOARD_FROM_PARAM = 'from'
export const DASHBOARD_TO_PARAM = 'to'
export const DASHBOARD_PERIOD_PARAM = 'period'
export const DASHBOARD_GROUPING_PARAM = 'group'
export const DASHBOARD_COMPARE_PARAM = 'compare'
export const DASHBOARD_LAYOUT_PARAM = 'layout'

/** How the Dashboard arranges its ranges: side by side as columns, or stacked as rows. */
export const dashboardLayouts = ['columns', 'rows'] as const

export type DashboardLayout = (typeof dashboardLayouts)[number]

export function parseDashboardLayout(raw: string | null): DashboardLayout {
  return dashboardLayouts.find((layout) => layout === raw) ?? 'columns'
}
const TYPE_PARAM = 'type'
const TAG_PARAM = 'tag'

export { ALL_SINCE }

const OUTDOOR_TYPES: ActivityType[] = ['ROAD', 'MOUNTAIN', 'GRAVEL']

export interface DashboardState {
  /** The range as absolute dates, with any relative date resolved against today. */
  range: DateRange
  /** The range as stored in the URL, where a bound may be a relative date such as `now-7d`. */
  rangeInput: DateRange
  /** The quick range that is active; undefined for a custom range. */
  period: Period | undefined
  grouping: Grouping
  /** Only the type and tag filters apply to the dashboard. */
  filters: ActivityFilters
  indoor: boolean
  outdoor: boolean
  /** The comparison range shown beside the main range; undefined while compare mode is off. */
  compare: ResolvedCompare | undefined
  layout: DashboardLayout
  /** Canonical URL parameters of all filters, used to match saved presets. */
  search: string
}

export interface DashboardStateActions {
  setPeriod: (period: Period) => void
  setFrom: (from: string) => void
  setTo: (to: string) => void
  setGrouping: (grouping: Grouping) => void
  setIndoor: (indoor: boolean) => void
  setOutdoor: (outdoor: boolean) => void
  setTagIds: (ids: string[]) => void
  /** Turns compare mode on with the given mode, or off with undefined. */
  setCompareMode: (mode: CompareMode | undefined) => void
  setLayout: (layout: DashboardLayout) => void
  applySearch: (search: string) => void
  reset: () => void
}

/** The dashboard's filters as read from, and written to, the URL. */
export function useDashboardPageState(): DashboardState & DashboardStateActions {
  useRememberedSearch('athlify.dashboard.search.v1')
  const [params, setParams] = useSearchParams()
  const paramsKey = params.toString()
  const today = useMemo(() => new Date(), [])

  const state = useMemo<DashboardState>(() => {
    const current = new URLSearchParams(paramsKey)
    const periodParam = current.get(DASHBOARD_PERIOD_PARAM)
    const period = periods.includes(periodParam as Period)
      ? parsePeriod(periodParam, '42d')
      : undefined
    const range = parseDateRange(
      current.get(DASHBOARD_FROM_PARAM),
      current.get(DASHBOARD_TO_PARAM),
      defaultDateRange(today),
      today,
      period,
    )
    const rawFrom = current.get(DASHBOARD_FROM_PARAM) ?? ''
    const rawTo = current.get(DASHBOARD_TO_PARAM) ?? ''
    const rangeInput = validateDateRange(rawFrom, rawTo, today).valid
      ? { from: rawFrom, to: rawTo }
      : range
    const grouping = parseGrouping(current.get(DASHBOARD_GROUPING_PARAM))
    const { types, tagIds } = parseActivityFilters(current)
    const indoor = types?.includes('INDOOR') ?? false
    const outdoor = types?.some((type) => type !== 'INDOOR') ?? false
    const compareMode = parseCompareMode(current.get(DASHBOARD_COMPARE_PARAM))
    const compare = compareMode
      ? resolveCompareRange({
          mode: compareMode,
          main: range,
          mainUnbounded: range.from === ALL_SINCE,
        })
      : undefined

    const canonical = new URLSearchParams()
    if (period) canonical.set(DASHBOARD_PERIOD_PARAM, period)
    else {
      canonical.set(DASHBOARD_FROM_PARAM, rangeInput.from)
      canonical.set(DASHBOARD_TO_PARAM, rangeInput.to)
    }
    canonical.set(DASHBOARD_GROUPING_PARAM, grouping)
    for (const type of types ?? []) canonical.append(TYPE_PARAM, type)
    for (const id of tagIds ?? []) canonical.append(TAG_PARAM, id)
    if (compare) canonical.set(DASHBOARD_COMPARE_PARAM, compare.mode)
    const layout = parseDashboardLayout(current.get(DASHBOARD_LAYOUT_PARAM))
    if (layout === 'rows') canonical.set(DASHBOARD_LAYOUT_PARAM, layout)

    return {
      range,
      rangeInput,
      period,
      grouping,
      filters: { types, tagIds },
      indoor,
      outdoor,
      compare,
      layout,
      search: canonical.toString(),
    }
  }, [paramsKey, today])

  const update = useCallback(
    (change: (next: URLSearchParams) => void) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          change(next)
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  const setTypes = useCallback(
    (indoor: boolean, outdoor: boolean) =>
      update((next) => {
        next.delete(TYPE_PARAM)
        if (indoor === outdoor) return
        for (const type of indoor ? (['INDOOR'] as ActivityType[]) : OUTDOOR_TYPES) {
          next.append(TYPE_PARAM, type)
        }
      }),
    [update],
  )

  return {
    ...state,
    setPeriod: (period) =>
      update((next) => {
        next.set(DASHBOARD_PERIOD_PARAM, period)
        next.delete(DASHBOARD_FROM_PARAM)
        next.delete(DASHBOARD_TO_PARAM)
      }),
    setFrom: (from) =>
      update((next) => {
        next.set(DASHBOARD_FROM_PARAM, from || ALL_SINCE)
        next.set(DASHBOARD_TO_PARAM, state.rangeInput.to)
        next.delete(DASHBOARD_PERIOD_PARAM)
      }),
    setTo: (to) =>
      update((next) => {
        next.set(DASHBOARD_FROM_PARAM, state.rangeInput.from)
        next.set(DASHBOARD_TO_PARAM, to || localDateKey(today))
        next.delete(DASHBOARD_PERIOD_PARAM)
      }),
    setGrouping: (grouping) => update((next) => next.set(DASHBOARD_GROUPING_PARAM, grouping)),
    // An unticked pair means "no type filter", so ticking both also shows every type.
    setIndoor: (indoor) => setTypes(indoor, state.outdoor),
    setOutdoor: (outdoor) => setTypes(state.indoor, outdoor),
    setTagIds: (ids) =>
      update((next) => {
        next.delete(TAG_PARAM)
        for (const id of ids) next.append(TAG_PARAM, id)
      }),
    setLayout: (layout) =>
      update((next) => {
        if (layout === 'rows') next.set(DASHBOARD_LAYOUT_PARAM, layout)
        else next.delete(DASHBOARD_LAYOUT_PARAM)
      }),
    setCompareMode: (mode) =>
      update((next) => {
        if (mode) next.set(DASHBOARD_COMPARE_PARAM, mode)
        else next.delete(DASHBOARD_COMPARE_PARAM)
      }),
    applySearch: (search) => setParams(new URLSearchParams(search), { replace: true }),
    reset: () => setParams(new URLSearchParams(), { replace: true }),
  }
}
