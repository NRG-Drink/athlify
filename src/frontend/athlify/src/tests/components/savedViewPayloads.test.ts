import { describe, expect, it } from 'vitest'
import { activitiesSavedViewCodec } from '../../features/activities/ActivitiesGridState'
import { bodyStatsGridStateCodec } from '../../features/body-stats/BodyStatsGridState'
import { dashboardViewCodec } from '../../features/dashboard/dashboardViewCodec'
import { eventsGridStateCodec } from '../../features/events/EventsGridState'

// Payloads as stored on servers today. A codec that no longer reads or writes one of them breaks the
// users' views.
const eventsPayload = {
  filters: {
    quick: 'a',
    from: '2026-01-01',
    to: '',
    grid: { name: { filterType: 'text', type: 'contains', filter: 'x' } },
  },
  sort: [{ colId: 'name', sort: 'asc' }],
  columns: [{ colId: 'name', width: 200, hide: false }],
}

const bodyStatsPayload = {
  filters: { quick: '', from: '', to: '2026-02-01', grid: {} },
  sort: [{ colId: 'date', sort: 'desc' }],
  columns: [{ colId: 'weight', width: 120, hide: true, pinned: null }],
  extra: { metrics: ['weight'], kinds: { 'body.weight': 'bar' }, grouping: 'week' },
}

const activitiesPayload = {
  filters: {
    quick: 'a',
    from: '2026-01-01',
    to: '',
    grid: { type: { values: ['1'] } },
  },
  sort: [{ colId: 'distance', sort: 'desc' }],
  columns: [{ colId: 'name', width: 200, hide: false, pinned: null }],
}

const activitiesVersion1Payload = {
  query: 'type=1&q=a&from=2026-01-01&sort=-distance',
  columns: activitiesPayload.columns,
}

const dashboardPayload = {
  filters: { period: '42d', grouping: 'day', typeIds: ['1'], tagIds: [], layout: 'columns' },
  sort: [{ colId: 'distance', sort: 'desc' }],
  columns: [{ colId: 'weight', width: 120, hide: true, pinned: null }],
  extra: {
    charts: [{ id: 'a', open: true, metrics: ['track.distance'], kinds: {}, showEvents: false }],
    tableWidth: 55,
  },
}

const dashboardVersion1Payload = { search: 'period=42d&group=day&type=1' }

const stored = [
  { scope: 'events', codec: eventsGridStateCodec.savedView, version: 1, payload: eventsPayload },
  {
    scope: 'body stats',
    codec: bodyStatsGridStateCodec.savedView,
    version: 1,
    payload: bodyStatsPayload,
  },
  { scope: 'activities', codec: activitiesSavedViewCodec, version: 2, payload: activitiesPayload },
  { scope: 'dashboard', codec: dashboardViewCodec, version: 2, payload: dashboardPayload },
]

describe('saved view payloads stored today', () => {
  for (const { scope, codec, version, payload } of stored) {
    for (const fullWidth of [undefined, true]) {
      if (scope === 'dashboard' && fullWidth) continue
      const data = fullWidth ? { ...payload, fullWidth } : payload
      it(`reads and writes the ${scope} payload${fullWidth ? ' with full width' : ''}`, () => {
        const parsed = codec.parse(data, version)

        expect(parsed).not.toBeNull()
        expect(codec.serialize(parsed as never)).toEqual(data)
      })
    }
  }

  it('reads version 1 of the activities payload as the current one', () => {
    for (const fullWidth of [undefined, true]) {
      const parsed = activitiesSavedViewCodec.parse({ ...activitiesVersion1Payload, fullWidth }, 1)

      expect(parsed).toEqual(activitiesSavedViewCodec.parse({ ...activitiesPayload, fullWidth }, 2))
    }
  })

  it('reads version 1 of the dashboard payload as its filters alone', () => {
    expect(dashboardViewCodec.parse(dashboardVersion1Payload, 1)).toEqual({
      filters: dashboardPayload.filters,
    })
  })

  it('reads no payload of a version a page does not know', () => {
    for (const { codec, payload } of stored) expect(codec.parse(payload, 99)).toBeNull()
  })
})
