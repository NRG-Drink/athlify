import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { TrendBucket, TrendMarker, TrendSeries } from '../../components/TrendChart'
import type { Grouping } from '../../lib/aggregate'
import type { DateRange } from '../../lib/period'
import type { ActivityFilters } from '../activities/activityFilters'
import type { BodyStatsMetricKey } from '../body-stats/bodyStatsMetrics'
import type { MetricDefinition } from '../../lib/metrics'
import type { TrackMetric } from './dashboardMetrics'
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

const fitnessLines = [
  { key: 'ctl', color: 'var(--chakra-colors-chart-primary)' },
  { key: 'atl', color: 'var(--chakra-colors-chart-effort)' },
  { key: 'tsb', color: 'var(--chakra-colors-chart-form)' },
] as const

type Source = ReturnType<typeof useDashboardActivities>

export interface DashboardRangeOptions {
  /** The range to show; undefined loads nothing, for a comparison panel that is switched off. */
  range: DateRange | undefined
  filters: ActivityFilters
  grouping: Grouping
  refreshKey: number
  trackMetric: TrackMetric
  bodyMetric: MetricDefinition<BodyStatsMetricKey>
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
  trackSeries: TrendSeries[]
  fitnessSeries: TrendSeries[]
  bodySeries: TrendSeries[]
  markers: readonly TrendMarker[]
}

export function useDashboardRange({
  range,
  filters,
  grouping,
  refreshKey,
  trackMetric,
  bodyMetric,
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

  const trackSeries = useMemo<TrendSeries[]>(() => {
    const values = new Map<string, number>()
    for (const [key, bucket] of view.activities) {
      const value = trackMetric.value(bucket)
      if (value !== undefined) values.set(key, value)
    }
    return [
      {
        key: trackMetric.key,
        label: t(trackMetric.labelKey),
        unit: trackMetric.unit,
        decimals: trackMetric.decimals,
        color: 'var(--chakra-colors-chart-primary)',
        kind: 'bar',
        values,
      },
    ]
  }, [view, trackMetric, t])

  const fitnessSeries = useMemo<TrendSeries[]>(
    () =>
      fitnessLines.map(({ key, color }) => ({
        key,
        label: t(`dashboard.fitness.${key}`),
        unit: 'TSS',
        decimals: 0,
        color,
        kind: 'line',
        values: new Map([...view.fitness].map(([bucket, day]) => [bucket, day[key]])),
      })),
    [view, t],
  )

  const bodySeries = useMemo<TrendSeries[]>(() => {
    const values = new Map<string, number>()
    for (const [key, bucket] of view.bodyStats) values.set(key, bucket[bodyMetric.key])
    return [
      {
        key: bodyMetric.key,
        label: t(bodyMetric.labelKey),
        unit: bodyMetric.unit,
        decimals: bodyMetric.decimals,
        color: 'var(--chakra-colors-chart-secondary)',
        kind: 'line',
        values,
      },
    ]
  }, [view, bodyMetric, t])

  const eventsReady = events.status === 'ready'

  return {
    range: viewRange,
    activities,
    bodyStats,
    eventsReady,
    view,
    tableRows,
    buckets,
    trackSeries,
    fitnessSeries,
    bodySeries,
    markers: eventsReady ? view.markers : NO_MARKERS,
  }
}
