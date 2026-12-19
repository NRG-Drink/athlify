import type { TrendSeries } from '../../components/TrendChart'
import type { BodyStatsMetricKey } from '../body-stats/bodyStatsMetrics'
import {
  chartMetrics,
  trackMetricByKey,
  type ChartKind,
  type ChartMetric,
  type FitnessMetricKey,
  type TrackMetricKey,
} from './dashboardMetrics'
import type { DashboardView } from './dashboardView'

/** The data a chart draws from: the Dashboard passes its whole view, other pages only what they have. */
export type SeriesSource = Pick<DashboardView, 'activities' | 'fitness' | 'bodyStats'>

/** Series colours in selection order; further series repeat them with a dashed line. */
const seriesColors = [
  'var(--chakra-colors-chart-primary)',
  'var(--chakra-colors-chart-effort)',
  'var(--chakra-colors-chart-form)',
  'var(--chakra-colors-chart-secondary)',
] as const

/** What one Dashboard chart shows: the metric ids and the chart types the user picked. */
export interface ChartSelection {
  metrics: readonly string[]
  kinds: Readonly<Record<string, ChartKind>>
}

function valuesOf(metric: ChartMetric, view: SeriesSource): Map<string, number> {
  const values = new Map<string, number>()
  if (metric.group === 'track' || metric.key === 'tss') {
    const track = trackMetricByKey(metric.key as TrackMetricKey)
    for (const [key, bucket] of view.activities) {
      const value = track.value(bucket)
      if (value !== undefined) values.set(key, value)
    }
  } else if (metric.group === 'fitness') {
    for (const [key, day] of view.fitness) values.set(key, day[metric.key as FitnessMetricKey])
  } else {
    for (const [key, bucket] of view.bodyStats) {
      const value = bucket[metric.key as BodyStatsMetricKey]
      if (value !== undefined) values.set(key, value)
    }
  }
  return values
}

/** The series of one chart over the buckets of a view, in registry order. */
export function buildChartSeries(
  selection: ChartSelection,
  view: SeriesSource,
  translate: (key: string) => string,
): TrendSeries[] {
  let paletteIndex = 0
  return chartMetrics
    .filter((metric) => selection.metrics.includes(metric.id))
    .map((metric) => {
      const index = metric.colorToken ? 0 : paletteIndex++
      return {
        key: metric.id,
        label: translate(metric.labelKey),
        unit: metric.unit,
        axis: metric.axis,
        axisLabel: metric.axisLabelKey ? translate(metric.axisLabelKey) : undefined,
        decimals: metric.decimals,
        color: metric.colorToken
          ? `var(--chakra-colors-${metric.colorToken})`
          : seriesColors[index % seriesColors.length],
        dash: metric.colorToken || index < seriesColors.length ? undefined : '6 3',
        kind: selection.kinds[metric.id] ?? metric.defaultKind,
        values: valuesOf(metric, view),
      }
    })
}
