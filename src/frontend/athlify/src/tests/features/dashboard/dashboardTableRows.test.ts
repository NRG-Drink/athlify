import { describe, expect, it } from 'vitest'
import { buildTableRows } from '../../../features/dashboard/dashboardTableRows'
import type { DashboardView } from '../../../features/dashboard/dashboardView'

const labels = { axis: () => '', full: () => 'Woche' }

const view = (): DashboardView => ({
  buckets: [
    { key: '2026-10-05', start: new Date(2026, 9, 5) },
    { key: '2026-10-12', start: new Date(2026, 9, 12) },
  ],
  activities: new Map(),
  bodyStats: new Map(),
  fitness: new Map(),
  hasData: true,
  markers: [
    {
      id: 'event-1',
      name: 'Unfall',
      color: 'var(--chakra-colors-red-solid)',
      startKey: '2026-10-05',
      endKey: '2026-10-12',
    },
    {
      id: 'event-2',
      name: 'Ziel',
      color: 'var(--chakra-colors-chart-form)',
      startKey: '2026-10-12',
      endKey: '2026-10-12',
    },
  ],
})

describe('buildTableRows events', () => {
  it('lists the events of a bucket as text and as chips', () => {
    const [first, second] = buildTableRows(view(), 'week', labels)

    expect(first.events).toBe('Unfall')
    expect(first.eventChips).toEqual([{ id: 'event-1', label: 'Unfall', colorPalette: 'gray' }])
    expect(second.events).toBe('Unfall, Ziel')
    expect(second.eventChips.map((chip) => chip.label)).toEqual(['Unfall', 'Ziel'])
  })
})
