import type { GridColumnState } from '../../components/ag-grid/useGridColumnPreferences'
import { bodyMetricKeys, type BodyMetricKey } from '../../lib/aggregate'
import { bodyFieldAliases } from '../body-stats/bodyFieldVariables'
import { chartMetricIdOf } from '../body-stats/bodyStatsMetrics'
import type { DashboardChartConfig } from './dashboardPreferences'

/** The measurements that an open chart or a shown table column displays. */
export function neededBodyStatsFields(
  charts: readonly DashboardChartConfig[],
  columns: readonly GridColumnState[],
): BodyMetricKey[] {
  const charted = new Set(charts.filter(({ open }) => open).flatMap(({ metrics }) => metrics))
  const listed = new Set(columns.filter(({ hide }) => !hide).map(({ colId }) => colId))
  return bodyMetricKeys.filter(
    (field) => charted.has(chartMetricIdOf(field)) || listed.has(bodyFieldAliases[field]),
  )
}
