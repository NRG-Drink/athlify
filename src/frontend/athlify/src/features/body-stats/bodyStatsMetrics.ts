import type { MetricDefinition } from '../../lib/metrics'

export type BodyStatsMetricKey =
  'weight' | 'bodyFatPercentage' | 'musclePercentage' | 'waterPercentage' | 'boneMass'

/** The single source for tiles, chart, table columns and form fields of a measurement. */
export const bodyStatsMetrics: readonly MetricDefinition<BodyStatsMetricKey>[] = [
  {
    key: 'weight',
    labelKey: 'bodyStats.metrics.weight',
    unit: 'kg',
    decimals: 1,
    min: 0,
    exclusiveMin: true,
  },
  {
    key: 'bodyFatPercentage',
    labelKey: 'bodyStats.metrics.bodyFatPercentage',
    unit: '%',
    decimals: 1,
    min: 0,
    max: 100,
  },
  {
    key: 'musclePercentage',
    labelKey: 'bodyStats.metrics.musclePercentage',
    unit: '%',
    decimals: 1,
    min: 0,
    max: 100,
  },
  {
    key: 'waterPercentage',
    labelKey: 'bodyStats.metrics.waterPercentage',
    unit: '%',
    decimals: 1,
    min: 0,
    max: 100,
  },
  {
    key: 'boneMass',
    labelKey: 'bodyStats.metrics.boneMass',
    unit: 'kg',
    decimals: 1,
    min: 0,
    exclusiveMin: true,
  },
]

export const defaultMetricKeys: readonly BodyStatsMetricKey[] = ['weight']

/** The known keys of a list, once each and in the order of the registry; unknown entries are dropped. */
export function parseMetricKeys(raw: unknown): BodyStatsMetricKey[] {
  const list: unknown[] = Array.isArray(raw) ? raw : []
  return bodyStatsMetrics.filter(({ key }) => list.includes(key)).map(({ key }) => key)
}

/** Reads the `metric` URL parameter: one key (an older link) or several separated by commas. */
export const parseMetricParam = (raw: string | null): BodyStatsMetricKey[] =>
  parseMetricKeys(raw?.split(',').map((entry) => entry.trim()))

export const metricParamOf = (keys: readonly BodyStatsMetricKey[]): string => keys.join(',')

/** The chart metric id of a measurement, as the Dashboard registry names it. */
export const chartMetricIdOf = (key: BodyStatsMetricKey): string => `body.${key}`
