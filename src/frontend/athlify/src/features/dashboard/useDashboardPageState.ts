import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepFullScreen } from '../../layouts/useTableFullScreen'
import { useRememberedSearch } from '../../components/useRememberedSearch'
import type { Grouping } from '../../lib/aggregate'
import type { CompareMode, ResolvedCompare } from '../../lib/compareRange'
import { ALL_SINCE, localDateKey, type DateRange, type Period } from '../../lib/period'
import { appendSortList, SORT_PARAM, type SortList } from '../../lib/sort'
import {
  pruneActivityFilters,
  type ActivityFilters,
  type KnownActivityIds,
} from '../activities/activityFilters'
import {
  canonicalDashboardSort,
  DASHBOARD_COMPARE_PARAM,
  DASHBOARD_FROM_PARAM,
  DASHBOARD_GROUPING_PARAM,
  DASHBOARD_LAYOUT_PARAM,
  DASHBOARD_PERIOD_PARAM,
  DASHBOARD_TAG_PARAM,
  DASHBOARD_TO_PARAM,
  DASHBOARD_TYPE_PARAM,
  readDashboardUrl,
  writeDashboardUrl,
  type DashboardLayout,
  type DashboardViewFilters,
} from './dashboardUrlFormat'

export { ALL_SINCE }

export interface DashboardState {
  /** The range as absolute dates, with any relative date resolved against today. */
  range: DateRange
  /** The range as stored in the URL, where a bound may be a relative date such as `now-7d`. */
  rangeInput: DateRange
  /** The rolling range a view or link names; undefined for a chosen time range. */
  period: Period | undefined
  grouping: Grouping
  /** Only the activity type and tag filters apply to the dashboard. */
  filters: ActivityFilters
  /** The comparison range shown beside the main range; undefined while compare mode is off. */
  compare: ResolvedCompare | undefined
  layout: DashboardLayout
  /** Table sort of both compared tables; empty for the default order. */
  sort: SortList
  /** All filters as a saved preset holds them. */
  viewFilters: DashboardViewFilters
  /** Canonical URL parameters of all filters, without the sort. */
  search: string
}

export interface DashboardStateActions {
  setFrom: (from: string) => void
  setTo: (to: string) => void
  setGrouping: (grouping: Grouping) => void
  setTypeIds: (ids: string[]) => void
  setTagIds: (ids: string[]) => void
  /** Turns compare mode on with the given mode, or off with undefined. */
  setCompareMode: (mode: CompareMode | undefined) => void
  setLayout: (layout: DashboardLayout) => void
  setSort: (sort: SortList) => void
  applyFilters: (filters: DashboardViewFilters, sort: SortList) => void
  /** Removes types and tags and goes back to the default range; the display settings stay. */
  resetFilters: () => void
  /** Clears the filters and the table sort. */
  resetAll: () => void
}

export function useDashboardPageState(
  known?: KnownActivityIds,
): DashboardState & DashboardStateActions {
  useRememberedSearch('athlify.dashboard.search.v1')
  const [params, setParams] = useSearchParams()
  const paramsKey = params.toString()
  const today = useMemo(() => new Date(), [])
  const deletedIds = [
    ...params.getAll(DASHBOARD_TYPE_PARAM).filter((id) => known?.typeIds && !known.typeIds.has(id)),
    ...params.getAll(DASHBOARD_TAG_PARAM).filter((id) => known?.tagIds && !known.tagIds.has(id)),
  ].join(' ')

  const state = useMemo<DashboardState>(() => {
    const url = readDashboardUrl(new URLSearchParams(paramsKey), today)
    const deleted = new Set(deletedIds.split(' '))
    const remaining = (ids: string[] | undefined) => new Set(ids?.filter((id) => !deleted.has(id)))
    const { typeIds, tagIds } = pruneActivityFilters(url.activityFilters, {
      typeIds: remaining(url.activityFilters.typeIds),
      tagIds: remaining(url.activityFilters.tagIds),
    })
    const viewFilters = { ...url.filters, typeIds: typeIds ?? [], tagIds: tagIds ?? [] }

    return {
      range: url.range,
      rangeInput: url.rangeInput,
      period: viewFilters.period,
      grouping: viewFilters.grouping,
      filters: { typeIds, tagIds },
      compare: url.compare,
      layout: viewFilters.layout,
      sort: url.sort,
      viewFilters,
      search: writeDashboardUrl(new URLSearchParams(), viewFilters, []).toString(),
    }
  }, [paramsKey, today, deletedIds])

  const update = useCallback(
    (change: (next: URLSearchParams) => void, { flushSync = false } = {}) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          change(next)
          return next
        },
        { replace: true, flushSync },
      ),
    [setParams],
  )

  const setIds = (param: string, ids: string[]) =>
    update(
      (next) => {
        next.delete(param)
        for (const id of ids) next.append(param, id)
      },
      { flushSync: true },
    )

  const setSort = useCallback(
    (sort: SortList) =>
      update((next) => {
        next.delete(SORT_PARAM)
        appendSortList(next, canonicalDashboardSort(sort))
      }),
    [update],
  )

  const applyFilters = useCallback(
    (filters: DashboardViewFilters, sort: SortList) =>
      setParams(
        (current) =>
          keepFullScreen(current, writeDashboardUrl(new URLSearchParams(), filters, sort)),
        { replace: true },
      ),
    [setParams],
  )

  const resetAll = useCallback(
    () => setParams((current) => keepFullScreen(current, new URLSearchParams()), { replace: true }),
    [setParams],
  )

  return {
    ...state,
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
    setTypeIds: (ids) => setIds(DASHBOARD_TYPE_PARAM, ids),
    setTagIds: (ids) => setIds(DASHBOARD_TAG_PARAM, ids),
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
    setSort,
    applyFilters,
    resetFilters: () =>
      update((next) => {
        next.delete(DASHBOARD_TYPE_PARAM)
        next.delete(DASHBOARD_TAG_PARAM)
        next.delete(DASHBOARD_FROM_PARAM)
        next.delete(DASHBOARD_TO_PARAM)
        next.delete(DASHBOARD_PERIOD_PARAM)
      }),
    resetAll,
  }
}
