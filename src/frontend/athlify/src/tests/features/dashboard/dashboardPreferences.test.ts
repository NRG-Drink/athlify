import { describe, expect, it } from 'vitest'
import {
  addChart,
  clampTableWidth,
  parseDashboardPreferences,
  removeChart,
} from '../../../features/dashboard/dashboardPreferences'

const tableWidthOf = (stored: unknown) =>
  parseDashboardPreferences(JSON.stringify({ tableWidth: stored })).tableWidth

describe('dashboard table width preference', () => {
  it('defaults to 40 percent', () => {
    expect(parseDashboardPreferences(null).tableWidth).toBe(40)
    expect(tableWidthOf(undefined)).toBe(40)
  })

  it('keeps a stored width inside the allowed range', () => {
    expect(tableWidthOf(55)).toBe(55)
    expect(tableWidthOf(10)).toBe(25)
    expect(tableWidthOf(95)).toBe(70)
  })

  it('ignores a width that is not a finite number', () => {
    expect(tableWidthOf('60')).toBe(40)
    expect(tableWidthOf(null)).toBe(40)
  })

  it('rounds and clamps a width set by the divider', () => {
    expect(clampTableWidth(47.6)).toBe(48)
    expect(clampTableWidth(-5)).toBe(25)
    expect(clampTableWidth(100)).toBe(70)
  })
})

describe('dashboard charts preference', () => {
  const parse = (stored: unknown) => parseDashboardPreferences(JSON.stringify(stored))
  const metricsOf = (stored: unknown) => parse(stored).charts.map((chart) => chart.metrics)

  it('starts with one chart that shows the distance', () => {
    const [chart, ...others] = parseDashboardPreferences(null).charts
    expect(others).toEqual([])
    expect(chart).toMatchObject({ open: true, metrics: ['track.distance'], kinds: {} })
  })

  it('keeps the stored charts with their own metrics, in registry order', () => {
    const preferences = parse({
      charts: [
        { id: 'a', open: false, metrics: ['body.weight', 'fitness.tss'], kinds: {} },
        { id: 'b', metrics: ['fitness.ctl'] },
      ],
    })
    expect(preferences.charts).toEqual([
      {
        id: 'a',
        open: false,
        metrics: ['fitness.tss', 'body.weight'],
        kinds: {},
        showEvents: true,
      },
      { id: 'b', open: true, metrics: ['fitness.ctl'], kinds: {}, showEvents: true },
    ])
  })

  it('drops unknown metrics, keeps every chart non-empty and never ends up without a chart', () => {
    expect(metricsOf({ charts: [{ id: 'a', metrics: ['fitness.tss', 'nope'] }] })).toEqual([
      ['fitness.tss'],
    ])
    expect(metricsOf({ charts: [{ id: 'a', metrics: [] }] })).toEqual([['track.distance']])
    expect(parse({ charts: [] }).charts).toHaveLength(1)
    expect(parse({ charts: 'x' }).charts).toHaveLength(1)
  })

  it('gives charts with a missing or repeated id a new one', () => {
    const ids = parse({ charts: [{ id: 'a' }, { id: 'a' }, {}] }).charts.map((chart) => chart.id)
    expect(new Set(ids).size).toBe(3)
    expect(ids[0]).toBe('a')
  })

  it('migrates the single chart of the previous version', () => {
    expect(
      parse({
        chartMetrics: ['track.hours', 'body.weight'],
        chartKinds: { 'track.hours': 'area' },
        cardsOpen: { chart: false, table: true },
      }).charts,
    ).toMatchObject([
      {
        id: 'chart-1',
        open: false,
        metrics: ['track.hours', 'body.weight'],
        kinds: { 'track.hours': 'area' },
      },
    ])
  })

  it('migrates the single track metric of the first version', () => {
    expect(
      parse({ trackMetric: 'elevationGain', bodyMetric: 'weight', cardsOpen: { track: false } })
        .charts,
    ).toMatchObject([{ open: false, metrics: ['track.elevationGain'] }])
    expect(metricsOf({ trackMetric: 'unknown' })).toEqual([['track.distance']])
  })

  it('shows events unless a chart says otherwise', () => {
    const shown = parse({
      charts: [{ id: 'a' }, { id: 'b', showEvents: false }, { id: 'c', showEvents: 'no' }],
    }).charts.map((chart) => chart.showEvents)
    expect(shown).toEqual([true, false, true])
    expect(parse({ chartMetrics: ['track.tss'] }).charts[0].showEvents).toBe(true)
  })

  it('keeps a valid chart type per known metric and drops the rest', () => {
    const [chart] = parse({
      charts: [
        {
          id: 'a',
          metrics: ['track.hours'],
          kinds: { 'track.hours': 'bar', 'track.nope': 'line', 'fitness.tss': 'pie' },
        },
      ],
    }).charts
    expect(chart.kinds).toEqual({ 'track.hours': 'bar' })
  })
})

describe('stored TSS metric of the former Track group', () => {
  it('moves track.tss and its kind to the Fitness group', () => {
    const [chart] = parseDashboardPreferences(
      JSON.stringify({
        charts: [{ id: 'a', metrics: ['track.tss'], kinds: { 'track.tss': 'line' } }],
      }),
    ).charts
    expect(chart.metrics).toEqual(['fitness.tss'])
    expect(chart.kinds).toEqual({ 'fitness.tss': 'line' })
  })
})

describe('adding and removing charts', () => {
  const chart = (id: string, metrics: string[]) => ({
    id,
    open: true,
    metrics,
    kinds: {},
    showEvents: true,
  })

  it('starts a new chart with a metric of the first topic that no chart shows', () => {
    const added = addChart([chart('a', ['track.distance'])])
    expect(added).toHaveLength(2)
    expect(added[1]).toMatchObject({
      open: true,
      metrics: ['fitness.tss'],
      kinds: {},
      showEvents: true,
    })

    const third = addChart(added)
    expect(third[2].metrics).toEqual(['body.weight'])
  })

  it('falls back to a metric that is not shown yet once every topic is used', () => {
    const added = addChart([
      chart('a', ['track.distance']),
      chart('b', ['fitness.ctl']),
      chart('c', ['body.weight']),
    ])
    expect(added[3].metrics).toEqual(['track.hours'])
  })

  it('gives every new chart its own id', () => {
    const charts = addChart(addChart([chart('a', ['track.distance'])]))
    expect(new Set(charts.map((entry) => entry.id)).size).toBe(3)
  })

  it('removes a chart but keeps the last one', () => {
    const two = [chart('a', ['track.distance']), chart('b', ['fitness.ctl'])]
    expect(removeChart(two, 'a').map((entry) => entry.id)).toEqual(['b'])
    expect(removeChart([two[0]], 'a').map((entry) => entry.id)).toEqual(['a'])
  })
})
