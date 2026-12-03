import { describe, expect, it } from 'vitest'
import { buildBodyStatsChartView, chartGroupingFor } from '../../../features/body-stats/bodyStatsChartView'
import {
  metricParamOf,
  parseMetricKeys,
  parseMetricParam,
} from '../../../features/body-stats/bodyStatsMetrics'
import {
  parseBodyStatsPreferences,
  parseLegacyMetric,
} from '../../../features/body-stats/bodyStatsPreferences'

const row = (date: Date, weight: number) => ({
  date,
  weight,
  bodyFatPercentage: 15,
  musclePercentage: 40,
  waterPercentage: 60,
  boneMass: 3,
})

describe('chart metrics', () => {
  it('keeps known keys once and in registry order', () => {
    expect(parseMetricKeys(['boneMass', 'nonsense', 'weight', 'weight'])).toEqual([
      'weight',
      'boneMass',
    ])
    expect(parseMetricKeys('weight')).toEqual([])
    expect(parseMetricKeys(undefined)).toEqual([])
  })

  it('reads one key of an old link and a comma-separated list', () => {
    expect(parseMetricParam('bodyFatPercentage')).toEqual(['bodyFatPercentage'])
    expect(parseMetricParam('boneMass, weight')).toEqual(['weight', 'boneMass'])
    expect(parseMetricParam('nonsense')).toEqual([])
    expect(parseMetricParam(null)).toEqual([])
    expect(metricParamOf(['weight', 'boneMass'])).toBe('weight,boneMass')
  })
})

describe('preferences', () => {
  it('falls back for damaged values', () => {
    expect(parseBodyStatsPreferences('{"controlsOpen":3,"chartOpen":"yes","chartKinds":7}')).toEqual({
      controlsOpen: true,
      chartOpen: true,
      chartKinds: {},
    })
    expect(parseBodyStatsPreferences('not json').chartOpen).toBe(true)
  })

  it('reads the chart state and the chart types', () => {
    expect(
      parseBodyStatsPreferences('{"chartOpen":false,"chartKinds":{"body.weight":"bar","x":"bar"}}'),
    ).toMatchObject({ chartOpen: false, chartKinds: { 'body.weight': 'bar' } })
  })

  it('finds the single metric of an older version', () => {
    expect(parseLegacyMetric('{"metric":"boneMass"}')).toBe('boneMass')
    expect(parseLegacyMetric('{"metric":"nonsense"}')).toBeUndefined()
    expect(parseLegacyMetric('broken')).toBeUndefined()
    expect(parseLegacyMetric(null)).toBeUndefined()
  })
})

describe('chart view', () => {
  it('groups by the span of the measurements', () => {
    expect(chartGroupingFor(30)).toBe('day')
    expect(chartGroupingFor(200)).toBe('week')
    expect(chartGroupingFor(2000)).toBe('month')
    expect(chartGroupingFor(9000)).toBe('year')
  })

  it('has no buckets without measurements', () => {
    expect(buildBodyStatsChartView([]).buckets).toEqual([])
  })

  it('averages the measurements of a bucket and lists empty days between them', () => {
    const view = buildBodyStatsChartView([
      row(new Date(2026, 9, 1, 8), 70),
      row(new Date(2026, 9, 1, 20), 72),
      row(new Date(2026, 9, 3, 8), 71),
    ])

    expect(view.grouping).toBe('day')
    expect(view.buckets.map(({ key }) => key)).toEqual(['2026-10-01', '2026-10-02', '2026-10-03'])
    expect(view.bodyStats.get('2026-10-01')?.weight).toBe(71)
    expect(view.bodyStats.has('2026-10-02')).toBe(false)
  })
})
