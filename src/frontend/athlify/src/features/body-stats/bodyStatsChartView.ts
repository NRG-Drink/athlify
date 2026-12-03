import {
  aggregateBodyStats,
  bucketRange,
  type BodyBucket,
  type BodyRow,
  type Grouping,
} from '../../lib/aggregate'
import { localDateKey } from '../../lib/period'

const DAY = 24 * 60 * 60 * 1000

/** The longest span in days that is drawn per day, per week and per month; longer spans are drawn per year. */
const SPAN_LIMITS: readonly [number, Grouping][] = [
  [90, 'day'],
  [730, 'week'],
  [3650, 'month'],
]

/** The grouping that keeps a chart over `spanDays` readable, so a long history is not one dot per day. */
export function chartGroupingFor(spanDays: number): Grouping {
  return SPAN_LIMITS.find(([limit]) => spanDays <= limit)?.[1] ?? 'year'
}

export interface BodyStatsChartView {
  grouping: Grouping
  /** First day of every bucket from the first to the last measurement, oldest first. */
  buckets: { key: string; start: Date }[]
  /** The mean of each metric per bucket that has measurements. */
  bodyStats: Map<string, BodyBucket>
}

/** The measurements (oldest first) as buckets of a grouping that fits their span. */
export function buildBodyStatsChartView(rows: readonly BodyRow[]): BodyStatsChartView {
  if (rows.length === 0) return { grouping: 'day', buckets: [], bodyStats: new Map() }
  const first = rows[0].date
  const last = rows[rows.length - 1].date
  const grouping = chartGroupingFor((last.getTime() - first.getTime()) / DAY)
  return {
    grouping,
    buckets: bucketRange(first, last, grouping).map((start) => ({
      key: localDateKey(start),
      start,
    })),
    bodyStats: new Map(aggregateBodyStats(rows, grouping).map((bucket) => [bucket.key, bucket])),
  }
}
