import { describe, expect, it } from 'vitest'
import {
  activitiesSavedViewCodec,
  parseActivitiesColumnState,
  serializeActivitiesColumnState,
  type ActivitiesSavedViewData,
} from '../../../features/activities/ActivitiesGridState'
import { defaultActivitySort, parseActivityQuery } from '../../../features/activities/activityQuery'

const parseActivitiesQueryOf = (search: string) => parseActivityQuery(new URLSearchParams(search))

describe('Activities grid state', () => {
  it('round-trips the saved query as URL parameters and the column state', () => {
    const view: ActivitiesSavedViewData = {
      query: {
        filters: { typeIds: ['type-road'] },
        gridFilters: { distance: { type: 'greaterThan', filter: 50 } },
        quickFilter: 'morning',
        fromFilter: '2026-01-01',
        toFilter: '2026-01-31',
        sort: [{ colId: 'distance', sort: 'desc' }],
      },
      columns: [
        { colId: 'date', width: 180, pinned: 'left' },
        { colId: 'description', width: 320, hide: false },
      ],
    }

    const data = activitiesSavedViewCodec.serialize(view)

    expect(typeof data.query).toBe('string')
    expect(activitiesSavedViewCodec.parse(JSON.parse(JSON.stringify(data)), 1)).toEqual(view)
  })

  it('stores the full-width choice and reads views saved without it', () => {
    const base = {
      query: parseActivitiesQueryOf('sort=-distance'),
      columns: [{ colId: 'date', width: 180 }],
    }

    for (const fullWidth of [true, false]) {
      const data = activitiesSavedViewCodec.serialize({ ...base, fullWidth })
      expect(data.fullWidth).toBe(fullWidth)
      expect(activitiesSavedViewCodec.parse(data, 1)?.fullWidth).toBe(fullWidth)
    }

    const legacy = activitiesSavedViewCodec.serialize(base)
    expect(legacy).not.toHaveProperty('fullWidth')
    expect(activitiesSavedViewCodec.parse(legacy, 1)?.fullWidth).toBeUndefined()
    expect(
      activitiesSavedViewCodec.parse({ ...legacy, fullWidth: 'yes' }, 1)?.fullWidth,
    ).toBeUndefined()
  })

  it('rejects a payload without a query and ignores unknown columns', () => {
    expect(activitiesSavedViewCodec.parse({ columns: [] }, 1)).toBeNull()
    expect(activitiesSavedViewCodec.parse(null, 1)).toBeNull()

    const parsed = activitiesSavedViewCodec.parse(
      {
        query: 'sort=-distance',
        columns: [
          { colId: 'date', width: 180, pinned: 'left' },
          { colId: 'unknown', width: 300 },
        ],
      },
      1,
    )

    expect(parsed).toMatchObject({
      query: { sort: [{ colId: 'distance', sort: 'desc' }] },
      columns: [{ colId: 'date', width: 180, pinned: 'left' }],
    })
    expect(parsed?.query.sort).not.toEqual(defaultActivitySort)
  })

  it('validates restored column state and serializes only known columns', () => {
    const raw = JSON.stringify([
      { colId: 'date', width: 180, hide: false, pinned: 'left' },
      { colId: 'unknown', width: 200 },
      { colId: 'distance', width: -1 },
    ])

    expect(parseActivitiesColumnState(raw)).toEqual([
      { colId: 'date', width: 180, hide: false, pinned: 'left' },
      { colId: 'distance', width: 100 },
    ])
    expect(
      serializeActivitiesColumnState([
        { colId: 'date', width: 180 },
        { colId: 'unknown', width: 200 },
      ]),
    ).toBe('[{"colId":"date","width":180}]')
  })

  it('keeps restored activity actions first and left-pinned', () => {
    const restored = parseActivitiesColumnState(
      JSON.stringify([
        { colId: 'date', width: 180, pinned: 'left' },
        { colId: 'actions', width: 70, pinned: 'right' },
        { colId: 'distance', width: 120 },
      ]),
    )

    expect(restored).toEqual([
      { colId: 'actions', width: 70, pinned: 'left' },
      { colId: 'date', width: 180, pinned: 'left' },
      { colId: 'distance', width: 120 },
    ])
  })

  it('keeps the meaning of a saved view that holds the vehicle filter and column', () => {
    const parsed = activitiesSavedViewCodec.parse(
      {
        query: `vehicle=${btoa('Vehicle:3')}&type=type-road`,
        columns: [
          { colId: 'vehicle', width: 150 },
          { colId: 'date', width: 180 },
        ],
      },
      1,
    )

    expect(parsed?.query.filters).toEqual({ typeIds: ['type-road'], bikeIds: [btoa('Bike:3')] })
    expect(parsed?.columns.map(({ colId }) => colId)).toEqual(['bike', 'date'])
  })

  it('reads a stored column layout that still names the vehicle column', () => {
    const columns = parseActivitiesColumnState(JSON.stringify([{ colId: 'vehicle', width: 150 }]))

    expect(columns).toEqual([{ colId: 'bike', width: 150 }])
  })
})
