import { describe, expect, it, vi } from 'vitest'
import {
  activityFiltersToWhere,
  applyActivityFilters,
  hasActivityFilters,
  parseActivityFilters,
  setActivityFilterValues,
  knownIds,
  pruneActivityFilters,
} from '../../../features/activities/activityFilters'

describe('activity filters', () => {
  it('counts no filter while no value is ticked', () => {
    expect(hasActivityFilters({})).toBe(false)
    expect(hasActivityFilters(parseActivityFilters(new URLSearchParams()))).toBe(false)
  })

  it.each(['type=type-indoor', 'bike=bike-1', 'tag=tag-1', 'wind=2'])(
    'counts %s as a filter',
    (search) => {
      expect(hasActivityFilters(parseActivityFilters(new URLSearchParams(search)))).toBe(true)
    },
  )

  it('parses every repeated value and ignores invalid enum values', () => {
    expect(
      parseActivityFilters(
        new URLSearchParams('type=type-indoor&type=type-road&bike=bike-1&tag=tag-1&wind=bad'),
      ),
    ).toEqual({
      typeIds: ['type-indoor', 'type-road'],
      bikeIds: ['bike-1'],
      tagIds: ['tag-1'],
    })
    expect(parseActivityFilters(new URLSearchParams('wind=bad'))).toEqual({})
  })

  it('maps ticked values to OR-lists in the GraphQL input', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-17T10:00:00Z'))
    expect(
      activityFiltersToWhere({
        typeIds: ['type-road', 'type-gravel'],
        bikeIds: ['bike-1', 'bike-2'],
        tagIds: ['tag-1'],
        winds: [4],
      }),
    ).toEqual({
      type: { id: { in: ['type-road', 'type-gravel'] } },
      bike: { id: { in: ['bike-1', 'bike-2'] } },
      tags: { some: { id: { in: ['tag-1'] } } },
      wind: { in: [4] },
    })
    expect(activityFiltersToWhere({})).toBeUndefined()
    vi.useRealTimers()
  })

  it('writes one parameter per ticked value and preserves unrelated parameters', () => {
    expect(
      applyActivityFilters(new URLSearchParams('view=table&type=type-road&wind=1'), {
        typeIds: ['type-indoor', 'type-gravel'],
      }).toString(),
    ).toBe('view=table&type=type-indoor&type=type-gravel')
  })

  it('sets the values of one filter, and drops an empty list', () => {
    expect(setActivityFilterValues({}, 'type', ['type-road', 'type-gravel'])).toEqual({
      typeIds: ['type-road', 'type-gravel'],
    })
    expect(setActivityFilterValues({ typeIds: ['type-road'] }, 'type', [])).toEqual({
      typeIds: undefined,
    })
    expect(setActivityFilterValues({ winds: [1] }, 'tag', ['tag-1'])).toEqual({
      winds: [1],
      tagIds: ['tag-1'],
    })
  })

  it('reads the old wind names from URLs and saved filters as numbers', () => {
    expect(parseActivityFilters(new URLSearchParams('wind=CALM&wind=STORMY&wind=3')).winds).toEqual(
      [1, 5, 3],
    )
    expect(setActivityFilterValues({}, 'wind', ['LIGHT', 'bad'])).toEqual({ winds: [2] })
  })

  it('clears every value of one filter and keeps the others', () => {
    expect(setActivityFilterValues({ typeIds: ['type-road'], winds: [1] }, 'type', [])).toEqual({
      typeIds: undefined,
      winds: [1],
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

describe('filters that name types and tags', () => {
  it('drops the values of deleted entries and keeps the rest', () => {
    const known = { typeIds: new Set(['type-road']), tagIds: new Set<string>() }

    expect(
      pruneActivityFilters({ typeIds: ['type-road', 'gone'], tagIds: ['gone'], winds: [1] }, known),
    ).toEqual({ typeIds: ['type-road'], tagIds: undefined, winds: [1] })
  })

  it('returns the same filters when nothing is gone or the list is not complete', () => {
    const filters = { typeIds: ['type-road'], tagIds: ['tag-1'] }

    expect(pruneActivityFilters(filters, {})).toBe(filters)
    expect(pruneActivityFilters(filters, { typeIds: new Set(['type-road']) })).toBe(filters)
    expect(knownIds({ nodes: [{ id: 'a' }], pageInfo: { hasNextPage: true } })).toBeUndefined()
    expect(knownIds({ nodes: [{ id: 'a' }] })).toEqual(new Set(['a']))
  })
})
