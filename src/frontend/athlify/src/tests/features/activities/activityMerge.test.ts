import { describe, expect, it } from 'vitest'
import { previewMerge, type MergeSource } from '../../../features/activities/activityMerge'

const activity = (overrides: Partial<MergeSource>): MergeSource => ({
  id: 'a',
  date: '2026-10-16T08:00:00Z',
  type: { id: 'type-road', name: 'Strasse', color: 'BLUE' },
  name: null,
  description: null,
  time: 3600,
  elapsedTime: null,
  distance: 30,
  elevationGain: null,
  tss: null,
  heartRateMin: null,
  heartRateMax: null,
  heartRateAverage: null,
  bike: null,
  ...overrides,
})

describe('previewMerge', () => {
  it('spans from the first start to the last end, stops included', () => {
    const merged = previewMerge([
      activity({ id: 'a', time: 600, elapsedTime: 900 }),
      activity({ id: 'b', date: '2026-10-16T09:00:00Z', time: 600, elapsedTime: 1000 }),
    ])

    expect(merged.elapsedTime).toBe(4600)
  })

  it('takes the summed time when the originals overlap', () => {
    const merged = previewMerge([
      activity({ id: 'a' }),
      activity({ id: 'b', date: '2026-10-16T08:10:00Z' }),
    ])

    expect(merged.elapsedTime).toBe(7200)
  })

  it('sums the values and takes the first original as the base', () => {
    const merged = previewMerge([
      activity({
        id: 'b',
        date: '2026-10-16T12:00:00Z',
        name: 'Rückweg',
        description: 'Heimweg',
        time: 1800,
        distance: 12.5,
        elevationGain: 100,
        heartRateMin: 85,
        heartRateMax: 170,
        heartRateAverage: 150,
      }),
      activity({
        id: 'a',
        name: 'Hinweg-Tour',
        description: 'Hinweg',
        elevationGain: 300,
        heartRateMin: 90,
        heartRateMax: 150,
        heartRateAverage: 120,
      }),
    ])

    expect(merged).toMatchObject({
      date: '2026-10-16T08:00:00Z',
      name: 'Hinweg-Tour',
      description: 'Hinweg',
      time: 5400,
      distance: 42.5,
      elevationGain: 400,
      tss: null,
      heartRateMin: 85,
      heartRateMax: 170,
      heartRateAverage: 130,
    })
  })

  it('leaves heart rate and elevation empty when no original has them', () => {
    const merged = previewMerge([activity({ id: 'a' }), activity({ id: 'b' })])

    expect(merged).toMatchObject({
      elevationGain: null,
      heartRateMin: null,
      heartRateAverage: null,
    })
  })
})
