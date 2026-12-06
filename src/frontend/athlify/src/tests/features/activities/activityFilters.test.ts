import { describe, expect, it, vi } from 'vitest'
import {
  activityFiltersToWhere,
  applyActivityFilters,
  parseActivityFilters,
  setActivityFilterValues,
} from '../../../features/activities/activityFilters'

describe('activity filters', () => {
  it('parses every repeated value and ignores invalid enum values', () => {
    expect(
      parseActivityFilters(
        new URLSearchParams('type=INDOOR&type=ROAD&type=bad&bike=bike-1&tag=tag-1&wind=bad'),
      ),
    ).toEqual({
      types: ['INDOOR', 'ROAD'],
      bikeIds: ['bike-1'],
      tagIds: ['tag-1'],
    })
    expect(parseActivityFilters(new URLSearchParams('type=bad&wind=bad'))).toEqual({})
  })

  it('maps ticked values to OR-lists in the GraphQL input', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-17T10:00:00Z'))
    expect(
      activityFiltersToWhere({
        types: ['ROAD', 'GRAVEL'],
        bikeIds: ['bike-1', 'bike-2'],
        tagIds: ['tag-1'],
        winds: ['STRONG'],
      }),
    ).toEqual({
      type: { in: ['ROAD', 'GRAVEL'] },
      bike: { id: { in: ['bike-1', 'bike-2'] } },
      tags: { some: { id: { in: ['tag-1'] } } },
      wind: { in: ['STRONG'] },
    })
    expect(activityFiltersToWhere({})).toBeUndefined()
    vi.useRealTimers()
  })

  it('writes one parameter per ticked value and preserves unrelated parameters', () => {
    expect(
      applyActivityFilters(new URLSearchParams('view=table&type=ROAD&wind=CALM'), {
        types: ['INDOOR', 'GRAVEL'],
      }).toString(),
    ).toBe('view=table&type=INDOOR&type=GRAVEL')
  })

  it('sets the values of one filter, drops unknown enum values and an empty list', () => {
    expect(setActivityFilterValues({}, 'type', ['ROAD', 'GRAVEL'])).toEqual({
      types: ['ROAD', 'GRAVEL'],
    })
    expect(setActivityFilterValues({}, 'type', ['ROAD', 'bad'])).toEqual({ types: ['ROAD'] })
    expect(setActivityFilterValues({ types: ['ROAD'] }, 'type', [])).toEqual({ types: undefined })
    expect(setActivityFilterValues({ winds: ['CALM'] }, 'tag', ['tag-1'])).toEqual({
      winds: ['CALM'],
      tagIds: ['tag-1'],
    })
  })

  it('clears every value of one filter and keeps the others', () => {
    expect(setActivityFilterValues({ types: ['ROAD'], winds: ['CALM'] }, 'type', [])).toEqual({
      types: undefined,
      winds: ['CALM'],
    })
  })
})

describe('links and views from before vehicles became bikes', () => {
  const legacyId = btoa('Vehicle:7')
  const bikeId = btoa('Bike:7')

  it('reads the vehicle parameter as the bike filter and converts its global IDs', () => {
    expect(
      parseActivityFilters(new URLSearchParams(`vehicle=${legacyId}&bike=${bikeId}&vehicle=plain`))
        .bikeIds,
    ).toEqual([bikeId, 'plain'])
  })

  it('drops the vehicle parameter when the filters are written back', () => {
    const next = applyActivityFilters(new URLSearchParams(`vehicle=${legacyId}&q=x`), {
      bikeIds: [bikeId],
    })

    expect(next.getAll('vehicle')).toEqual([])
    expect(next.getAll('bike')).toEqual([bikeId])
    expect(next.get('q')).toBe('x')
  })
})
