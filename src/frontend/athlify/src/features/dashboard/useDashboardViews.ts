import { useCallback, useMemo } from 'react'
import { pageViewMatches } from '../../components/saved-views/pageViewMatches'
import { stableStringify } from '../../components/saved-views/stableStringify'
import { usePageViews } from '../../components/saved-views/usePageViews'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { pruneActivityFilters, type KnownActivityIds } from '../activities/activityFilters'
import { DASHBOARD_VIEW_STORAGE_KEY, type DashboardViewExtra } from './dashboardPreferences'
import type { DashboardViewFilters } from './dashboardUrlFormat'
import {
  dashboardViewCodec,
  type DashboardView,
  type DashboardViewData,
} from './dashboardViewCodec'
import type { DashboardDisplay } from './useDashboardDisplay'
import type { DashboardState, DashboardStateActions } from './useDashboardPageState'

function withoutDeletedIds(filters: DashboardViewFilters, known: KnownActivityIds | undefined) {
  const { typeIds, tagIds } = pruneActivityFilters(filters, known ?? {})
  return { ...filters, typeIds: typeIds ?? [], tagIds: tagIds ?? [] }
}

function sameDisplay(saved: DashboardViewExtra, shown: DashboardViewExtra) {
  const comparable = ({ charts, tableWidth }: DashboardViewExtra) =>
    stableStringify({
      tableWidth,
      charts: charts.map(({ open, metrics, kinds, showEvents }) => ({
        open,
        metrics,
        kinds,
        showEvents,
      })),
    })
  return comparable(saved) === comparable(shown)
}

export function dashboardViewMatches(
  view: DashboardViewData,
  shown: DashboardViewData,
  known?: KnownActivityIds,
): boolean {
  return pageViewMatches<DashboardViewFilters, DashboardViewExtra>(view, shown, {
    normalizeFilters: (filters) => withoutDeletedIds(filters, known),
    extraMatches: sameDisplay,
  })
}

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
    (view: DashboardViewData) => {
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
    (view: DashboardView) => dashboardViewMatches(view, current, known),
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
