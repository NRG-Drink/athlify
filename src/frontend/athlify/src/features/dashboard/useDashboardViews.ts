import { useCallback, useMemo } from 'react'
import { pageViewMatches } from '../../components/saved-views/pageViewMatches'
import { usePageViews } from '../../components/saved-views/usePageViews'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import type { KnownActivityIds } from '../activities/activityFilters'
import { DASHBOARD_VIEW_STORAGE_KEY, type DashboardViewExtra } from './dashboardPreferences'
import type { DashboardViewFilters } from './dashboardUrlFormat'
import { dashboardViewCodec, type DashboardView } from './dashboardViewCodec'
import type { DashboardDisplay } from './useDashboardDisplay'
import type { DashboardState, DashboardStateActions } from './useDashboardPageState'

/** A preset's filters without deleted types and tags, to compare them with the shown ones. */
function withoutDeletedIds(filters: DashboardViewFilters, known: KnownActivityIds | undefined) {
  const existing = (ids: string[], knownIds: ReadonlySet<string> | undefined) =>
    knownIds ? ids.filter((id) => knownIds.has(id)) : ids
  return {
    ...filters,
    typeIds: existing(filters.typeIds, known?.typeIds),
    tagIds: existing(filters.tagIds, known?.tagIds),
  }
}

/** Chart cards count by their content and order, not by their ids. */
function sameDisplay(saved: DashboardViewExtra, shown: DashboardViewExtra) {
  const comparable = ({ charts, tableWidth }: DashboardViewExtra) =>
    JSON.stringify({
      tableWidth,
      charts: charts.map(({ open, metrics, kinds, showEvents }) => ({
        open,
        metrics,
        kinds: Object.entries(kinds).sort(([left], [right]) => left.localeCompare(right)),
        showEvents,
      })),
    })
  return comparable(saved) === comparable(shown)
}

/** The user's saved presets as the controls of the preset picker. */
export function useDashboardViews(
  { viewFilters, sort, applyFilters, resetAll }: DashboardState & DashboardStateActions,
  { columns, extra, applyColumns, setExtra, reset: resetDisplay }: DashboardDisplay,
  known?: KnownActivityIds,
): SavedViewControls<DashboardView> {
  const current = useMemo(
    () => ({ filters: viewFilters, sort, columns, extra }),
    [columns, extra, sort, viewFilters],
  )

  const apply = useCallback(
    (view: DashboardView) => {
      applyFilters(view.filters, view.sort ?? sort)
      if (view.columns) applyColumns(view.columns)
      if (view.extra) setExtra(view.extra)
    },
    [applyColumns, applyFilters, setExtra, sort],
  )

  const reset = useCallback(() => {
    resetAll()
    resetDisplay()
  }, [resetAll, resetDisplay])

  const matches = useCallback(
    (view: DashboardView) =>
      pageViewMatches<DashboardViewFilters, DashboardViewExtra>(view, current, {
        normalizeFilters: (filters) => withoutDeletedIds(filters, known),
        extraMatches: sameDisplay,
      }),
    [current, known],
  )

  return usePageViews({
    scope: 'DASHBOARD',
    codec: dashboardViewCodec,
    storageKey: DASHBOARD_VIEW_STORAGE_KEY,
    current,
    matches,
    apply,
    reset,
  })
}
