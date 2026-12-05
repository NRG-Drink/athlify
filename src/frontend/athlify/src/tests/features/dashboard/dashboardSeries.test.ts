import { describe, expect, it } from 'vitest'
import { aggregateActivities, type ActivityRow } from '../../../lib/aggregate'
import { buildChartSeries, type SeriesSource } from '../../../features/dashboard/dashboardSeries'

const ride = (date: string, tss: number | null): ActivityRow => ({
  date: new Date(date),
  time: 3600,
  distance: 30,
  elevationGain: 100,
  tss,
})

describe('buildChartSeries', () => {
  it('draws the Training (TSS) series from the summed TSS of every day', () => {
    const activities = new Map(
      aggregateActivities(
        [
          ride('2026-11-24T08:00:00', 60),
          ride('2026-11-24T17:00:00', 40),
          ride('2026-11-25T08:00:00', null),
        ],
        'day',
      ).map((bucket) => [bucket.key, bucket]),
    )
    const view: SeriesSource = { activities, fitness: new Map(), bodyStats: new Map() }

    const [series] = buildChartSeries({ metrics: ['fitness.tss'], kinds: {} }, view, (key) => key)

    expect(series.unit).toBe('TSS')
    expect(series.axis).toBeUndefined()
    expect([...series.values]).toEqual([['2026-11-24', 100]])
  })

  it('always colours Fitness, Fatigue and Form the same, and numbers the other colours without gaps', () => {
    const view: SeriesSource = {
      activities: new Map(),
      fitness: new Map(),
      bodyStats: new Map(),
    }
    const colors = (metrics: string[]) =>
      Object.fromEntries(
        buildChartSeries({ metrics, kinds: {} }, view, (key) => key).map((entry) => [
          entry.key,
          entry.color,
        ]),
      )

    const mixed = colors(['track.distance', 'fitness.tsb', 'fitness.ctl', 'track.hours'])

    expect(mixed['fitness.ctl']).toBe('var(--chakra-colors-chart-ctl)')
    expect(mixed['fitness.tsb']).toBe('var(--chakra-colors-chart-tsb)')
    expect(colors(['fitness.atl'])['fitness.atl']).toBe('var(--chakra-colors-chart-atl)')
    expect(mixed['track.hours']).not.toBe(mixed['track.distance'])
  })
})
