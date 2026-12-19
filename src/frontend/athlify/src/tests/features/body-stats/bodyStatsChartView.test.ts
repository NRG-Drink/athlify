import { describe, expect, it } from 'vitest'
import {
  buildBodyStatsChartView,
  chartGroupingFor,
} from '../../../features/body-stats/bodyStatsChartView'
import {
  metricParamOf,
  parseMetricKeys,
  parseMetricParam,
} from '../../../features/body-stats/bodyStatsMetrics'
import {
  parseBodyStatsExtra,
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
    expect(parseBodyStatsPreferences('{"controlsOpen":3,"chartOpen":"yes"}')).toEqual({
      controlsOpen: null,
      chartOpen: true,
    })
    expect(parseBodyStatsPreferences('not json').chartOpen).toBe(true)
    expect(parseBodyStatsExtra('{"chartKinds":7}')).toEqual({
      chartKinds: {},
      chartGrouping: null,
    })
  })

  it('reads the chart state and the chart types', () => {
    expect(parseBodyStatsPreferences('{"chartOpen":false}').chartOpen).toBe(false)
    expect(
      parseBodyStatsExtra('{"chartKinds":{"body.weight":"bar","x":"bar"}}').chartKinds,
    ).toEqual({ 'body.weight': 'bar' })
  })

  it('reads the chosen grouping and ignores an unknown one', () => {
    expect(parseBodyStatsExtra('{"chartGrouping":"week"}').chartGrouping).toBe('week')
    expect(parseBodyStatsExtra('{"chartGrouping":"decade"}').chartGrouping).toBeNull()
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
    expect(chartGroupingFor(30)).toBe('hour')
    expect(chartGroupingFor(31)).toBe('day')
    expect(chartGroupingFor(90)).toBe('day')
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

    expect(view.grouping).toBe('hour')
    expect(view.buckets).toHaveLength(49)
    expect(view.bodyStats.get('2026-10-01T08')?.weight).toBe(70)
    expect(view.bodyStats.get('2026-10-01T20')?.weight).toBe(72)
    expect(view.bodyStats.has('2026-10-02T08')).toBe(false)
  })

  it('uses the chosen grouping when the span allows it, else the automatic one', () => {
    const rows = [row(new Date(2026, 9, 1, 8), 70), row(new Date(2026, 9, 20, 8), 72)]

    expect(buildBodyStatsChartView(rows).grouping).toBe('hour')
    expect(buildBodyStatsChartView(rows, 'week').grouping).toBe('week')
    expect(buildBodyStatsChartView(rows, 'week').autoGrouping).toBe('hour')

    const decade = [row(new Date(2016, 0, 1), 70), row(new Date(2026, 0, 1), 72)]
    const view = buildBodyStatsChartView(decade, 'day')
    expect(view.grouping).toBe('year')
    expect(view.allowedGroupings).toEqual(['week', 'month', 'year'])
  })

  it('averages the measurements of one hour', () => {
    const view = buildBodyStatsChartView([
      row(new Date(2026, 9, 1, 8, 5), 70),
      row(new Date(2026, 9, 1, 8, 50), 72),
    ])

    expect(view.bodyStats.get('2026-10-01T08')?.weight).toBe(71)
  })

  it('averages the measurements of a day once the span is longer than 30 days', () => {
    const view = buildBodyStatsChartView([
      row(new Date(2026, 8, 1, 8), 70),
      row(new Date(2026, 8, 1, 20), 72),
      row(new Date(2026, 9, 3, 8), 71),
    ])

    expect(view.grouping).toBe('day')
    expect(view.bodyStats.get('2026-09-01')?.weight).toBe(71)
    expect(view.bodyStats.has('2026-09-02')).toBe(false)
  })
})
