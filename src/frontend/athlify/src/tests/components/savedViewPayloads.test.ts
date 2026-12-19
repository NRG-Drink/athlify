import { describe, expect, it } from 'vitest'
import { activitiesSavedViewCodec } from '../../features/activities/ActivitiesGridState'
import { bodyStatsGridStateCodec } from '../../features/body-stats/BodyStatsGridState'
import { dashboardViewCodec } from '../../features/dashboard/dashboardPreferences'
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
  query: 'type=1&q=a&from=2026-01-01&sort=-distance',
  columns: [{ colId: 'name', width: 200, hide: false, pinned: null }],
}

const dashboardPayload = { search: 'period=42d&group=day' }

const stored = [
  { scope: 'events', codec: eventsGridStateCodec.savedView, payload: eventsPayload },
  { scope: 'body stats', codec: bodyStatsGridStateCodec.savedView, payload: bodyStatsPayload },
  { scope: 'activities', codec: activitiesSavedViewCodec, payload: activitiesPayload },
  { scope: 'dashboard', codec: dashboardViewCodec, payload: dashboardPayload },
]

describe('saved view payloads stored today', () => {
  for (const { scope, codec, payload } of stored) {
    for (const fullWidth of [undefined, true]) {
      if (scope === 'dashboard' && fullWidth) continue
      const data = fullWidth ? { ...payload, fullWidth } : payload
      it(`reads and writes the ${scope} payload${fullWidth ? ' with full width' : ''}`, () => {
        const parsed = codec.parse(data, 1)

        expect(parsed).not.toBeNull()
        expect(codec.serialize(parsed as never)).toEqual(data)
      })
    }
  }

  it('reads no payload of a version a page does not know', () => {
    for (const { codec, payload } of stored) expect(codec.parse(payload, 99)).toBeNull()
  })
})
