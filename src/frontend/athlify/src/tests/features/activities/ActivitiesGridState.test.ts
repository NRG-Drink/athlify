import { describe, expect, it } from 'vitest'
import {
  activitiesSavedViewCodec,
  parseActivitiesColumnState,
  serializeActivitiesColumnState,
  type ActivitiesSavedViewData,
} from '../../../features/activities/ActivitiesGridState'
import { defaultActivitySort } from '../../../features/activities/activityQuery'

describe('Activities grid state', () => {
  it('round-trips the saved filters, sort and column state', () => {
    const view: ActivitiesSavedViewData = {
      filters: {
        quick: 'morning',
        from: '2026-01-01',
        to: '2026-01-31',
        grid: {
          type: { values: ['type-road'] },
          distance: { filterType: 'number', type: 'greaterThan', filter: 50 },
        },
      },
      sort: [{ colId: 'distance', sort: 'desc' }],
      columns: [
        { colId: 'date', width: 180, pinned: 'left' },
        { colId: 'description', width: 320, hide: false },
      ],
    }

    const data = activitiesSavedViewCodec.serialize(view)

    expect(activitiesSavedViewCodec.parse(JSON.parse(JSON.stringify(data)), 2)).toEqual(view)
  })

  it('stores the full-width choice and reads views saved without it', () => {
    const base = {
      filters: { quick: '', from: '', to: '', grid: {} },
      sort: defaultActivitySort,
      columns: [{ colId: 'date', width: 180 }],
    }

    for (const fullWidth of [true, false]) {
      const data = activitiesSavedViewCodec.serialize({ ...base, fullWidth })
      expect(data).toMatchObject({ fullWidth })
      expect(activitiesSavedViewCodec.parse(data, 2)?.fullWidth).toBe(fullWidth)
    }

    const without = activitiesSavedViewCodec.serialize(base) as Record<string, unknown>
    expect(without).not.toHaveProperty('fullWidth')
    expect(activitiesSavedViewCodec.parse(without, 2)?.fullWidth).toBeUndefined()
    expect(
      activitiesSavedViewCodec.parse({ ...without, fullWidth: 'yes' }, 2)?.fullWidth,
    ).toBeUndefined()
  })

  it('reads version 1, which stored the URL parameters, and ignores unknown columns', () => {
    expect(activitiesSavedViewCodec.parse({ columns: [] }, 1)).toBeNull()
    expect(activitiesSavedViewCodec.parse(null, 1)).toBeNull()

    const parsed = activitiesSavedViewCodec.parse(
      {
        query: 'q=morning&from=2026-01-01&sort=-distance',
        columns: [
          { colId: 'date', width: 180, pinned: 'left' },
          { colId: 'unknown', width: 300 },
        ],
      },
      1,
    )

    expect(parsed).toEqual({
      filters: { quick: 'morning', from: '2026-01-01', to: '', grid: {} },
      sort: [{ colId: 'distance', sort: 'desc' }],
      columns: [{ colId: 'date', width: 180, pinned: 'left' }],
    })
  })

  it('keeps a version 1 view without a start date open to every activity', () => {
    const parsed = activitiesSavedViewCodec.parse({ query: 'q=morning', columns: [] }, 1)

    expect(parsed?.filters.from).toBe('')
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

    expect(parsed?.filters.grid).toEqual({
      type: { values: ['type-road'] },
      bike: { values: [btoa('Bike:3')] },
    })
    expect(parsed?.columns?.map(({ colId }) => colId)).toEqual(['bike', 'date'])
  })

  it('reads a stored column layout that still names the vehicle column', () => {
    const columns = parseActivitiesColumnState(JSON.stringify([{ colId: 'vehicle', width: 150 }]))

    expect(columns).toEqual([{ colId: 'bike', width: 150 }])
  })
})
