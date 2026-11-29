import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { TrendBucket, TrendMarker, TrendSeries } from '../../components/TrendChart'
import type { Grouping } from '../../lib/aggregate'
import type { DateRange } from '../../lib/period'
import type { ActivityFilters } from '../activities/activityFilters'
import type { BodyStatsMetricKey } from '../body-stats/bodyStatsMetrics'
import {
  trackMetricByKey,
  type ChartKind,
  type ChartMetric,
  type FitnessMetricKey,
  type TrackMetricKey,
} from './dashboardMetrics'
import { buildTableRows, type DashboardTableRow } from './dashboardTableRows'
import { buildDashboardView, type DashboardView } from './dashboardView'
import type { BucketLabels } from './useBucketLabels'
import {
  useDashboardActivities,
  useDashboardBodyStats,
  useDashboardEvents,
  type DashboardData,
} from './useDashboardData'

const NO_ACTIVITIES: DashboardData['activities'] = []
const NO_BODY_STATS: DashboardData['bodyStats'] = []
const NO_EVENTS: DashboardData['events'] = []
const NO_MARKERS: TrendMarker[] = []

/** Stand-in range while a range is not shown, so the hooks keep their order without loading. */
const IDLE_RANGE: DateRange = { from: '1900-01-01', to: '1900-01-01' }

/** Series colours in selection order; further series repeat them with a dashed line. */
const seriesColors = [
  'var(--chakra-colors-chart-primary)',
  'var(--chakra-colors-chart-effort)',
  'var(--chakra-colors-chart-form)',
  'var(--chakra-colors-chart-secondary)',
] as const

function valuesOf(metric: ChartMetric, view: DashboardView): Map<string, number> {
  const values = new Map<string, number>()
  if (metric.group === 'track') {
    const track = trackMetricByKey(metric.key as TrackMetricKey)
    for (const [key, bucket] of view.activities) {
      const value = track.value(bucket)
      if (value !== undefined) values.set(key, value)
    }
  } else if (metric.group === 'fitness') {
    for (const [key, day] of view.fitness) values.set(key, day[metric.key as FitnessMetricKey])
  } else {
    for (const [key, bucket] of view.bodyStats) {
      values.set(key, bucket[metric.key as BodyStatsMetricKey])
    }
  }
  return values
}

type Source = ReturnType<typeof useDashboardActivities>

export interface DashboardRangeOptions {
  /** The range to show; undefined loads nothing, for a comparison panel that is switched off. */
  range: DateRange | undefined
  filters: ActivityFilters
  grouping: Grouping
  refreshKey: number
  /** The metrics the chart shows, in the order of its series. */
  chartMetrics: readonly ChartMetric[]
  /** The chart type the user picked per metric id. */
  chartKinds: Readonly<Record<string, ChartKind>>
  labels: BucketLabels
}

/** Everything one Dashboard panel shows for its range. */
export interface DashboardRangeResult {
  range: DateRange
  activities: Source
  bodyStats: Pick<Source, 'status' | 'retry'>
  eventsReady: boolean
  view: DashboardView
  /** Undefined until all sources are loaded. */
  tableRows: DashboardTableRow[] | undefined
  buckets: TrendBucket[]
  chartSeries: TrendSeries[]
  markers: readonly TrendMarker[]
}

export function useDashboardRange({
  range,
  filters,
  grouping,
  refreshKey,
  chartMetrics,
  chartKinds,
  labels,
}: DashboardRangeOptions): DashboardRangeResult {
  const { t } = useTranslation()
  const activities = useDashboardActivities(range, filters, refreshKey)
  const bodyStats = useDashboardBodyStats(range, refreshKey)
  const events = useDashboardEvents(range, refreshKey)
  const viewRange = range ?? IDLE_RANGE
  const allReady =
    activities.status === 'ready' && bodyStats.status === 'ready' && events.status === 'ready'

  const activityRows = activities.status === 'ready' ? activities.data : NO_ACTIVITIES
  const bodyRows = bodyStats.status === 'ready' ? bodyStats.data : NO_BODY_STATS
  const eventRows = events.status === 'ready' ? events.data : NO_EVENTS
  const view = useMemo(() => {
    const data: DashboardData = {
      activities: activityRows,
      bodyStats: bodyRows,
      events: eventRows,
    }
    return buildDashboardView(data, viewRange, grouping)
  }, [activityRows, bodyRows, eventRows, viewRange, grouping])

  const tableRows = useMemo(
    () => (allReady ? buildTableRows(view, grouping, labels) : undefined),
    [allReady, view, grouping, labels],
  )

  const buckets = useMemo(
    () =>
      view.buckets.map(({ key, start }, _index, all) => ({
        key,
        label: labels.axis(
          start,
          grouping,
          start.getFullYear() !== all[0].start.getFullYear() ||
            start.getFullYear() !== all[all.length - 1].start.getFullYear(),
        ),
      })),
    [view, labels, grouping],
  )

  const chartSeries = useMemo<TrendSeries[]>(
    () =>
      chartMetrics.map((metric, index) => ({
        key: metric.id,
        label: t(metric.labelKey),
        unit: metric.unit,
        decimals: metric.decimals,
        color: seriesColors[index % seriesColors.length],
        dash: index < seriesColors.length ? undefined : '6 3',
        kind: chartKinds[metric.id] ?? metric.defaultKind,
        values: valuesOf(metric, view),
      })),
    [view, chartMetrics, chartKinds, t],
  )

  const eventsReady = events.status === 'ready'

  return {
    range: viewRange,
    activities,
    bodyStats,
    eventsReady,
    view,
    tableRows,
    buckets,
    chartSeries,
    markers: eventsReady ? view.markers : NO_MARKERS,
  }
}
