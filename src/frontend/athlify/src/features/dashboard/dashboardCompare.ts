import type { TrendSeries } from '../../components/TrendChart'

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

export function bucketIndexOf(
  buckets: ReadonlyArray<{ key: string }>,
  key: string | undefined,
): number | undefined {
  if (key === undefined) return undefined
  const index = buckets.findIndex((bucket) => bucket.key === key)
  return index < 0 ? undefined : index
}
