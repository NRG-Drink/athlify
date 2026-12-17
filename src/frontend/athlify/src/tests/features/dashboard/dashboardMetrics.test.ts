import { describe, expect, it } from 'vitest'
import {
  chartMetricGroups,
  chartMetrics,
  chartMetricsOfGroup,
  parseChartKind,
  parseChartMetricIds,
} from '../../../features/dashboard/dashboardMetrics'

describe('chart metrics', () => {
  it('offers every metric of the track, fitness and body topics once', () => {
    expect(chartMetricGroups.map((group) => chartMetricsOfGroup(group).length)).toEqual([4, 4, 5])
    expect(new Set(chartMetrics.map((metric) => metric.id)).size).toBe(chartMetrics.length)
  })

  it('lets Fitness, Fatigue and Form share one axis, apart from Training', () => {
    const axisOf = (id: string) => {
      const metric = chartMetrics.find((candidate) => candidate.id === id)
      return metric?.axis ?? metric?.unit
    }
    expect(new Set(['ctl', 'atl', 'tsb'].map((key) => axisOf(`fitness.${key}`))).size).toBe(1)
    expect(axisOf('fitness.tss')).toBe('TSS')
  })

  it('draws totals as bars and rates and body values as lines', () => {
    const kind = (id: string) => chartMetrics.find((metric) => metric.id === id)?.defaultKind
    expect(kind('track.distance')).toBe('bar')
    expect(kind('track.speed')).toBe('line')
    expect(kind('fitness.tss')).toBe('bar')
    expect(kind('fitness.ctl')).toBe('line')
    expect(kind('body.weight')).toBe('line')
  })

  it('reads a chart type and ignores anything else', () => {
    expect(parseChartKind('area')).toBe('area')
    expect(parseChartKind('pie')).toBeUndefined()
    expect(parseChartKind(3)).toBeUndefined()
  })

  it('parses stored ids and falls back to the distance', () => {
    expect(parseChartMetricIds(['track.hours', 'body.boneMass'])).toEqual([
      'track.hours',
      'body.boneMass',
    ])
    expect(parseChartMetricIds('track.hours')).toEqual(['track.distance'])
    expect(parseChartMetricIds([])).toEqual(['track.distance'])
  })
})
