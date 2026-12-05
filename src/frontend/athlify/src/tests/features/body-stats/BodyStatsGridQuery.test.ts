import { describe, expect, it, vi } from 'vitest'
import {
  dayEndIso,
  dayStartIso,
  defaultOrder,
  getGridQuery,
} from '../../../features/body-stats/BodyStatsGridQuery'

describe('getGridQuery', () => {
  it('sorts newest first by default', () => {
    expect(getGridQuery([], {}, null)).toEqual({ where: null, order: defaultOrder })
  })

  it('maps the grid sort and appends the id as tie-break', () => {
    expect(
      getGridQuery(
        [
          { colId: 'weight', sort: 'asc' },
          { colId: 'actions', sort: 'desc' },
        ],
        {},
        null,
      ).order,
    ).toEqual([{ weight: 'ASC' }, { id: 'DESC' }])
  })

  it('maps number filters', () => {
    expect(
      getGridQuery(
        [],
        {
          weight: { filter: 70, type: 'greaterThan' },
          boneMass: { filter: 3, filterTo: 4, type: 'inRange' },
        },
        null,
      ).where,
    ).toEqual({
      and: [{ weight: { gt: 70 } }, { boneMass: { gte: 3, lte: 4 } }],
    })
  })

  it('maps the ID filter to a global id and offers no range', () => {
    expect(getGridQuery([], { id: { filter: 42, type: 'equals' } }, null).where).toEqual({
      id: { eq: btoa('BodyStats:42') },
    })
    expect(getGridQuery([], { id: { filter: 42, type: 'notEqual' } }, null).where).toEqual({
      id: { neq: btoa('BodyStats:42') },
    })
    expect(getGridQuery([], { id: { filter: 42, type: 'greaterThan' } }, null).where).toBeNull()
    expect(getGridQuery([], { id: { filter: 1.5, type: 'equals' } }, null).where).toBeNull()
    expect(getGridQuery([{ colId: 'id', sort: 'asc' }], {}, null).order).toEqual([{ id: 'ASC' }])
  })

  it('maps text filters of the note, including blank', () => {
    expect(getGridQuery([], { comment: { filter: 'easy', type: 'contains' } }, null).where).toEqual(
      { comment: { contains: 'easy' } },
    )
    expect(getGridQuery([], { comment: { type: 'blank' } }, null).where).toEqual({
      or: [{ comment: { eq: null } }, { comment: { eq: '' } }],
    })
  })

  it('maps date filters to local day bounds', () => {
    const start = dayStartIso('2026-10-02')!
    const end = dayEndIso('2026-10-02')!
    expect(
      getGridQuery([], { date: { dateFrom: '2026-10-02 00:00:00', type: 'equals' } }, null).where,
    ).toEqual({ date: { gte: start, lte: end } })
    expect(
      getGridQuery([], { date: { dateFrom: '2026-10-02 00:00:00', type: 'lessThan' } }, null).where,
    ).toEqual({ date: { lt: start } })
    expect(
      getGridQuery(
        [],
        { date: { dateFrom: '2026-10-02 00:00:00', dateTo: '2026-10-05 00:00:00', type: 'inRange' } },
        null,
      ).where,
    ).toEqual({ date: { gte: start, lte: dayEndIso('2026-10-05') } })
  })

  it('resolves relative dates against the current time on every query', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 9, 10, 15))
      const filter = { date: { dateFrom: 'now-3d/d', type: 'equals' } }
      expect(getGridQuery([], filter, null).where).toEqual({
        date: { gte: dayStartIso('2026-10-07'), lte: dayEndIso('2026-10-07') },
      })
      vi.setSystemTime(new Date(2026, 9, 20, 9))
      expect(getGridQuery([], filter, null).where).toEqual({
        date: { gte: dayStartIso('2026-10-17'), lte: dayEndIso('2026-10-17') },
      })
      expect(
        getGridQuery([], { date: { dateFrom: 'now-7d', dateTo: 'now', type: 'inRange' } }, null)
          .where,
      ).toEqual({ date: { gte: dayStartIso('2026-10-13'), lte: dayEndIso('2026-10-20') } })
    } finally {
      vi.useRealTimers()
    }
  })

  it('ignores an invalid relative date', () => {
    expect(getGridQuery([], { date: { dateFrom: 'now-3x', type: 'equals' } }, null).where).toBeNull()
  })

  it('ignores no-op filters and combines them with the page filter', () => {
    const base = { comment: { contains: 'x' } }
    expect(getGridQuery([], { weight: { type: 'none' } }, base).where).toEqual(base)
    expect(getGridQuery([], { weight: { filter: 70, type: 'equals' } }, base).where).toEqual({
      and: [base, { weight: { eq: 70 } }],
    })
  })
})
