import type { ActivityBucket } from '../../lib/aggregate'
import type { MetricUnit } from '../../lib/metrics'
import { bodyStatsMetrics } from '../body-stats/bodyStatsMetrics'

export const trackMetricKeys = ['distance', 'hours', 'elevationGain', 'tss', 'speed'] as const

export type TrackMetricKey = (typeof trackMetricKeys)[number]

export interface TrackMetric {
  key: TrackMetricKey
  /** i18n key of the label. */
  labelKey: string
  unit: MetricUnit
  decimals: number
  value: (bucket: ActivityBucket) => number | undefined
}

export const trackMetrics: readonly TrackMetric[] = [
  {
    key: 'distance',
    labelKey: 'dashboard.metrics.distance',
    unit: 'km',
    decimals: 1,
    value: (bucket) => bucket.distance,
  },
  {
    key: 'hours',
    labelKey: 'dashboard.metrics.hours',
    unit: 'h',
    decimals: 1,
    value: (bucket) => bucket.hours,
  },
  {
    key: 'elevationGain',
    labelKey: 'dashboard.metrics.elevationGain',
    unit: 'm',
    decimals: 0,
    value: (bucket) => bucket.elevationGain,
  },
  {
    key: 'tss',
    labelKey: 'dashboard.metrics.tss',
    unit: 'TSS',
    decimals: 0,
    value: (bucket) => bucket.tss,
  },
  {
    key: 'speed',
    labelKey: 'dashboard.metrics.speed',
    unit: 'km/h',
    decimals: 1,
    value: (bucket) => bucket.speed,
  },
]

export const trackMetricByKey = (key: TrackMetricKey) =>
  trackMetrics.find((metric) => metric.key === key) ?? trackMetrics[0]

export const parseTrackMetric = (raw: unknown): TrackMetricKey =>
  trackMetrics.find((metric) => metric.key === raw)?.key ?? 'distance'

export const chartMetricGroups = ['track', 'fitness', 'body'] as const

/** The topic a chart metric belongs to; the chart card has one multi-select per group. */
export type ChartMetricGroup = (typeof chartMetricGroups)[number]

export const fitnessMetricKeys = ['ctl', 'atl', 'tsb'] as const

const fitnessMetricUnits: Readonly<Record<(typeof fitnessMetricKeys)[number], MetricUnit>> = {
  ctl: 'CTL',
  atl: 'ATL',
  tsb: 'TSB',
}

export type FitnessMetricKey = (typeof fitnessMetricKeys)[number]

export const chartKinds = ['bar', 'line', 'area'] as const

/** How the chart draws a metric. */
export type ChartKind = (typeof chartKinds)[number]

export const parseChartKind = (raw: unknown): ChartKind | undefined =>
  chartKinds.find((kind) => kind === raw)

/** A metric the single Dashboard chart can show; `id` is `<group>.<key>`. */
export interface ChartMetric {
  id: string
  group: ChartMetricGroup
  key: string
  /** i18n key of the label. */
  labelKey: string
  unit: MetricUnit
  /** Metrics with the same axis share one y-axis; defaults to the unit. */
  axis?: string
  /** i18n key of the title of a shared axis; defaults to the unit. */
  axisLabelKey?: string
  /** A fixed chart colour token, so the metric always has the same colour; unset takes the next palette colour. */
  colorToken?: string
  decimals: number
  /** How the metric is drawn until the user picks another type. */
  defaultKind: ChartKind
}

export const chartMetrics: readonly ChartMetric[] = [
  ...trackMetrics
    .filter(({ key }) => key !== 'tss')
    .map(({ key, labelKey, unit, decimals }): ChartMetric => ({
      id: `track.${key}`,
      group: 'track',
      key,
      labelKey,
      unit,
      decimals,
      defaultKind: key === 'speed' ? 'line' : 'bar',
    })),
  {
    id: 'fitness.tss',
    group: 'fitness',
    key: 'tss',
    labelKey: 'dashboard.metrics.tss',
    unit: 'TSS',
    decimals: 0,
    defaultKind: 'bar',
  },
  ...fitnessMetricKeys.map((key): ChartMetric => ({
    id: `fitness.${key}`,
    group: 'fitness',
    key,
    labelKey: `dashboard.fitness.${key}`,
    unit: fitnessMetricUnits[key],
    axis: 'fitness',
    axisLabelKey: 'dashboard.fitness.title',
    colorToken: `chart-${key}`,
    decimals: 0,
    defaultKind: 'line',
  })),
  ...bodyStatsMetrics.map(({ key, labelKey, unit, decimals }): ChartMetric => ({
    id: `body.${key}`,
    group: 'body',
    key,
    labelKey,
    unit,
    decimals,
    defaultKind: 'line',
  })),
]

export const defaultChartMetricIds: readonly string[] = ['track.distance']

/** Stored ids of metrics that moved to another group. */
const movedChartMetricIds: Readonly<Record<string, string>> = { 'track.tss': 'fitness.tss' }

export const currentChartMetricId = (id: string) => movedChartMetricIds[id] ?? id

export const chartMetricById = (id: string) => chartMetrics.find((metric) => metric.id === id)

export const chartMetricsOfGroup = (group: ChartMetricGroup) =>
  chartMetrics.filter((metric) => metric.group === group)

/** Reads stored metric ids: unknown and repeated ids are dropped, and the result is never empty. */
export function parseChartMetricIds(raw: unknown): string[] {
  const ids = Array.isArray(raw)
    ? chartMetrics
        .filter((metric) => raw.some((id) => currentChartMetricId(String(id)) === metric.id))
        .map((metric) => metric.id)
    : []
  return ids.length > 0 ? ids : [...defaultChartMetricIds]
}
