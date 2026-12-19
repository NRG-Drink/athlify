import { localDateKey } from './period'

export const groupings = ['day', 'week', 'month', 'year'] as const

export type Grouping = (typeof groupings)[number]

export const defaultGrouping: Grouping = 'week'

/** The groupings of a chart that has no picker: the user's groupings plus single hours. */
export type ChartGrouping = Grouping | 'hour'

/** Reads a grouping from user-controlled input; unknown values fall back. */
export function parseGrouping(raw: string | null | undefined): Grouping {
  return groupings.find((grouping) => grouping === raw) ?? defaultGrouping
}

/** First local moment of the bucket that contains `date`; weeks start on Monday (ISO). */
export function bucketStart(date: Date, grouping: ChartGrouping): Date {
  const year = date.getFullYear()
  const month = date.getMonth()
  const day = date.getDate()
  switch (grouping) {
    case 'hour':
      return new Date(year, month, day, date.getHours())
    case 'day':
      return new Date(year, month, day)
    case 'week':
      return new Date(year, month, day - ((date.getDay() + 6) % 7))
    case 'month':
      return new Date(year, month, 1)
    case 'year':
      return new Date(year, 0, 1)
  }
}

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** ISO 8601 week number and week-year of a date. */
export function isoWeek(date: Date): { week: number; year: number } {
  const thursday = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  thursday.setDate(thursday.getDate() + 3 - ((thursday.getDay() + 6) % 7))
  const firstThursday = new Date(thursday.getFullYear(), 0, 4)
  const offset = (firstThursday.getDay() + 6) % 7
  const week =
    1 + Math.round(((thursday.getTime() - firstThursday.getTime()) / DAY_MS - 3 + offset) / 7)
  return { week, year: thursday.getFullYear() }
}

/** Sortable key of the bucket's first moment: `YYYY-MM-DD`, or `YYYY-MM-DDTHH` for an hour. */
export function bucketKey(date: Date, grouping: ChartGrouping): string {
  const start = bucketStart(date, grouping)
  const day = localDateKey(start)
  return grouping === 'hour' ? `${day}T${String(start.getHours()).padStart(2, '0')}` : day
}

export interface ActivityRow {
  date: Date
  /** Moving time in seconds. */
  time: number
  /** Kilometres. */
  distance: number
  /** Metres. */
  elevationGain: number | null
  tss: number | null
}

export interface ActivityBucket {
  key: string
  start: Date
  count: number
  /** Hours. */
  hours: number
  distance: number
  elevationGain: number
  /** Undefined when no activity of the bucket has a TSS. */
  tss: number | undefined
  /** Kilometres per hour over the whole bucket; undefined without time. */
  speed: number | undefined
}

export const bodyMetricKeys = [
  'weight',
  'bodyFatPercentage',
  'musclePercentage',
  'waterPercentage',
  'boneMass',
] as const

export type BodyMetricKey = (typeof bodyMetricKeys)[number]

/** A measurement with the values that were loaded for it. */
export type BodyRow = { date: Date } & Partial<Record<BodyMetricKey, number>>

export type BodyBucket = {
  key: string
  start: Date
  count: number
} & Partial<Record<BodyMetricKey, number>>

const SECONDS_PER_HOUR = 3600

/** The first day of every bucket from the one containing `from` up to the one containing `to`. */
export function bucketRange(from: Date, to: Date, grouping: ChartGrouping): Date[] {
  const starts: Date[] = []
  const last = bucketStart(to, grouping).getTime()
  let start = bucketStart(from, grouping)
  while (start.getTime() <= last) {
    const previous = starts[starts.length - 1]
    if (!previous || bucketKey(previous, grouping) !== bucketKey(start, grouping))
      starts.push(start)
    const next = new Date(start)
    if (grouping === 'hour') next.setTime(next.getTime() + HOUR_MS)
    else if (grouping === 'day') next.setDate(next.getDate() + 1)
    else if (grouping === 'week') next.setDate(next.getDate() + 7)
    else if (grouping === 'month') next.setMonth(next.getMonth() + 1)
    else next.setFullYear(next.getFullYear() + 1)
    start = next
  }
  return starts
}

/** One bucket per period that has activities, oldest first; activities are summed. */
export function aggregateActivities(
  rows: readonly ActivityRow[],
  grouping: Grouping,
): ActivityBucket[] {
  const buckets = new Map<string, ActivityBucket & { seconds: number }>()
  for (const row of rows) {
    const start = bucketStart(row.date, grouping)
    const key = localDateKey(start)
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = {
        key,
        start,
        count: 0,
        hours: 0,
        distance: 0,
        elevationGain: 0,
        tss: undefined,
        speed: undefined,
        seconds: 0,
      }
      buckets.set(key, bucket)
    }
    bucket.count += 1
    bucket.seconds += row.time
    bucket.distance += row.distance
    bucket.elevationGain += row.elevationGain ?? 0
    if (row.tss !== null) {
      bucket.tss = (bucket.tss ?? 0) + row.tss
    }
  }
  return [...buckets.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ seconds, ...bucket }) => ({
      ...bucket,
      hours: seconds / SECONDS_PER_HOUR,
      speed: seconds > 0 ? bucket.distance / (seconds / SECONDS_PER_HOUR) : undefined,
    }))
}

/** One bucket per period that has measurements, oldest first; each metric is the mean of its values. */
export function aggregateBodyStats(
  rows: readonly BodyRow[],
  grouping: ChartGrouping,
): BodyBucket[] {
  const entries = new Map<string, { start: Date; rows: BodyRow[] }>()
  for (const row of rows) {
    const key = bucketKey(row.date, grouping)
    const entry = entries.get(key)
    if (entry) entry.rows.push(row)
    else entries.set(key, { start: bucketStart(row.date, grouping), rows: [row] })
  }
  return [...entries.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, { start, rows: measured }]) => {
      const bucket: BodyBucket = { key, start, count: measured.length }
      for (const metric of bodyMetricKeys) {
        const values = measured.flatMap((row) => row[metric] ?? [])
        if (values.length > 0) {
          bucket[metric] = values.reduce((total, value) => total + value, 0) / values.length
        }
      }
      return bucket
    })
}
