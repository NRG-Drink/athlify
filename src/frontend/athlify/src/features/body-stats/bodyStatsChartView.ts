import {
  aggregateBodyStats,
  bucketKey,
  bucketRange,
  type BodyBucket,
  type BodyRow,
  type ChartGrouping,
} from '../../lib/aggregate'

const DAY = 24 * 60 * 60 * 1000

/** The longest span in days that is drawn per hour, per day, per week and per month; longer spans are drawn per year. */
const SPAN_LIMITS: readonly [number, ChartGrouping][] = [
  [30, 'hour'],
  [90, 'day'],
  [730, 'week'],
  [3650, 'month'],
]

/** The grouping that keeps a chart over `spanDays` readable, so a long history is not one dot per day. */
export function chartGroupingFor(spanDays: number): ChartGrouping {
  return SPAN_LIMITS.find(([limit]) => spanDays <= limit)?.[1] ?? 'year'
}

/** Every grouping of the chart, finest first. */
export const chartGroupings: readonly ChartGrouping[] = ['hour', 'day', 'week', 'month', 'year']

/** The most buckets a chart may be drawn with; a finer manual grouping of a long span is not offered. */
export const MAX_CHART_BUCKETS = 1500

const BUCKET_DAYS: Record<ChartGrouping, number> = {
  hour: 1 / 24,
  day: 1,
  week: 7,
  month: 30.4,
  year: 365.25,
}

/** The groupings that keep a chart over `spanDays` within `MAX_CHART_BUCKETS`. */
export function allowedGroupingsFor(spanDays: number): ChartGrouping[] {
  return chartGroupings.filter(
    (grouping) => spanDays / BUCKET_DAYS[grouping] + 1 <= MAX_CHART_BUCKETS,
  )
}

export interface BodyStatsChartView {
  /** The grouping the chart is drawn with: the user's choice if it is allowed, else `autoGrouping`. */
  grouping: ChartGrouping
  /** The grouping that fits the span, used when the user has not chosen one. */
  autoGrouping: ChartGrouping
  /** The groupings the user may pick for this span. */
  allowedGroupings: readonly ChartGrouping[]
  /** First moment of every bucket from the first to the last measurement, oldest first. */
  buckets: { key: string; start: Date }[]
  /** The mean of each metric per bucket that has measurements. */
  bodyStats: Map<string, BodyBucket>
}

/** The measurements (oldest first) as buckets of the chosen grouping, or of one that fits their span. */
export function buildBodyStatsChartView(
  rows: readonly BodyRow[],
  chosen: ChartGrouping | null = null,
): BodyStatsChartView {
  if (rows.length === 0) {
    return {
      grouping: 'day',
      autoGrouping: 'day',
      allowedGroupings: chartGroupings,
      buckets: [],
      bodyStats: new Map(),
    }
  }
  const first = rows[0].date
  const last = rows[rows.length - 1].date
  const spanDays = (last.getTime() - first.getTime()) / DAY
  const autoGrouping = chartGroupingFor(spanDays)
  const allowedGroupings = allowedGroupingsFor(spanDays)
  const grouping = chosen && allowedGroupings.includes(chosen) ? chosen : autoGrouping
  return {
    grouping,
    autoGrouping,
    allowedGroupings,
    buckets: bucketRange(first, last, grouping).map((start) => ({
      key: bucketKey(start, grouping),
      start,
    })),
    bodyStats: new Map(aggregateBodyStats(rows, grouping).map((bucket) => [bucket.key, bucket])),
  }
}
