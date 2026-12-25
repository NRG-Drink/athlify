import { useMemo } from 'react'
import type { TrendBucket, TrendMarker } from '../../components/TrendChart'
import type { BodyMetricKey, Grouping } from '../../lib/aggregate'
import type { DateRange } from '../../lib/period'
import type { ActivityFilters } from '../activities/activityFilters'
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
const NO_FIELDS: readonly BodyMetricKey[] = []

/** Stand-in range while a range is not shown, so the hooks keep their order without loading. */
const IDLE_RANGE: DateRange = { from: '1900-01-01', to: '1900-01-01' }

type Source = ReturnType<typeof useDashboardActivities>

export interface DashboardRangeOptions {
  /** The range to show; undefined loads nothing, for a comparison panel that is switched off. */
  range: DateRange | undefined
  filters: ActivityFilters
  grouping: Grouping
  /** The measurements a chart or column shows; nothing else is loaded. */
  bodyFields: readonly BodyMetricKey[]
  refreshKey: number
  labels: BucketLabels
}

/** Everything one Dashboard panel shows for its range. */
export interface DashboardRangeResult {
  range: DateRange
  activities: Source
  bodyStats: Pick<Source, 'status' | 'retry'>
  /** The shown data belongs to an earlier range or filter while the new one loads. */
  refreshing: boolean
  /** The measurements that the loaded rows hold values for. */
  loadedBodyFields: readonly BodyMetricKey[]
  events: Pick<Source, 'status' | 'retry'>
  view: DashboardView
  /** Undefined while loading or after activities or body values failed; failed events leave it set. */
  tableRows: DashboardTableRow[] | undefined
  buckets: TrendBucket[]
  markers: readonly TrendMarker[]
}

export function useDashboardRange({
  range,
  filters,
  grouping,
  bodyFields,
  refreshKey,
  labels,
}: DashboardRangeOptions): DashboardRangeResult {
  const activities = useDashboardActivities(range, filters, refreshKey)
  const bodyStats = useDashboardBodyStats(range, bodyFields, refreshKey)
  const events = useDashboardEvents(range, refreshKey)
  const viewRange = range ?? IDLE_RANGE
  const tableReady =
    activities.status === 'ready' && bodyStats.status === 'ready' && events.status !== 'loading'

  const activityRows = activities.status === 'ready' ? activities.data : NO_ACTIVITIES
  const bodyRows = bodyStats.status === 'ready' ? bodyStats.data.rows : NO_BODY_STATS
  const loadedBodyFields = bodyStats.status === 'ready' ? bodyStats.data.fields : NO_FIELDS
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
    () => (tableReady ? buildTableRows(view, grouping, labels) : undefined),
    [tableReady, view, grouping, labels],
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

  return {
    range: viewRange,
    activities,
    bodyStats,
    refreshing: activities.refreshing || bodyStats.refreshing || events.refreshing,
    loadedBodyFields,
    events,
    view,
    tableRows,
    buckets,
    markers: events.status === 'ready' ? view.markers : NO_MARKERS,
  }
}
