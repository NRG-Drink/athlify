import type { TrendSeries } from '../../components/TrendChart'
import { isoWeek, type Grouping } from '../../lib/aggregate'
import type { CompareMode } from '../../lib/compareRange'

/** One of the two compared ranges: the main range (A) or the comparison range (B). */
export type CompareSide = 'main' | 'comparison'

/** The bucket keys of each compared range that are marked together, in both directions. */
export interface BucketAlignment {
  toComparison: ReadonlyMap<string, string>
  toMain: ReadonlyMap<string, string>
}

interface AlignableBucket {
  key: string
  start: Date
}

function calendarSlot(start: Date, grouping: Grouping, yearsAhead: number): string {
  const year = start.getFullYear() + yearsAhead
  switch (grouping) {
    case 'week': {
      const iso = isoWeek(start)
      return `${iso.year + yearsAhead}-W${iso.week}`
    }
    case 'month':
      return `${year}-${start.getMonth() + 1}`
    case 'day':
      return `${year}-${start.getMonth() + 1}-${start.getDate()}`
    case 'year':
      return String(year)
  }
}

function pairByCalendarSlot(
  main: readonly AlignableBucket[],
  comparison: readonly AlignableBucket[],
  grouping: Grouping,
): [string, string][] {
  const mainKeyBySlot = new Map(
    main.map((bucket) => [calendarSlot(bucket.start, grouping, 0), bucket.key]),
  )
  return comparison.flatMap((bucket): [string, string][] => {
    const mainKey = mainKeyBySlot.get(calendarSlot(bucket.start, grouping, 1))
    return mainKey === undefined ? [] : [[mainKey, bucket.key]]
  })
}

function pairByPosition(
  main: readonly AlignableBucket[],
  comparison: readonly AlignableBucket[],
): [string, string][] {
  return main
    .slice(0, comparison.length)
    .map((bucket, index): [string, string] => [bucket.key, comparison[index].key])
}

/**
 * Pairs the buckets of the compared ranges: the same calendar week, month, day or year for the
 * same period last year, the same position for the previous period. Unpaired buckets stay alone.
 */
export function alignBuckets(
  main: readonly AlignableBucket[],
  comparison: readonly AlignableBucket[],
  mode: CompareMode,
  grouping: Grouping,
): BucketAlignment {
  const pairs =
    mode === 'lastYear'
      ? pairByCalendarSlot(main, comparison, grouping)
      : pairByPosition(main, comparison)
  return {
    toComparison: new Map(pairs),
    toMain: new Map(pairs.map(([mainKey, comparisonKey]) => [comparisonKey, mainKey])),
  }
}

/** A y-axis range shared by the charts of several panels, from the lowest to the highest value. */
export type ValueDomain = readonly [number, number]

export function sharedDomain(
  ...seriesLists: ReadonlyArray<readonly TrendSeries[]>
): ValueDomain | undefined {
  let min = 0
  let max: number | undefined
  for (const series of seriesLists) {
    for (const entry of series) {
      for (const value of entry.values.values()) {
        if (!Number.isFinite(value)) continue
        min = Math.min(min, value)
        max = max === undefined ? value : Math.max(max, value)
      }
    }
  }
  if (max === undefined) return undefined
  return [min, Math.max(max, 0)]
}

/** The shared range of every axis that appears in the series, by axis; series of one unit share an axis unless they name another. */
export type ValueDomains = Readonly<Record<string, ValueDomain>>

export function sharedDomainsByUnit(
  ...seriesLists: ReadonlyArray<readonly TrendSeries[]>
): ValueDomains {
  const axisOf = (entry: TrendSeries) => entry.axis ?? entry.unit
  const axes = new Set(seriesLists.flatMap((series) => series.map(axisOf)))
  const domains: Record<string, ValueDomain> = {}
  for (const axis of axes) {
    const domain = sharedDomain(
      ...seriesLists.map((series) => series.filter((entry) => axisOf(entry) === axis)),
    )
    if (domain) domains[axis] = domain
  }
  return domains
}

export function bucketIndexOf(
  buckets: ReadonlyArray<{ key: string }>,
  key: string | undefined,
): number | undefined {
  if (key === undefined) return undefined
  const index = buckets.findIndex((bucket) => bucket.key === key)
  return index < 0 ? undefined : index
}

/**
 * Rows of a compared panel: date header, one per chart and table. Both panels place them on the
 * rows of one shared grid, so the matching parts always have the same height side by side.
 */
export const dashboardPanelRows = (chartCount: number) => chartCount + 2
