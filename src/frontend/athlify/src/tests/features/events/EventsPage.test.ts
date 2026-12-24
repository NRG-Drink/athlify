import { describe, expect, it, vi } from 'vitest'
import { GridDateFilter } from '../../../components/ag-grid/GridDateFilter'
import i18next from 'i18next'
import { createEventsColumnDefs } from '../../../features/events/EventsGridColumns'
import { clearNoOpGridFilters } from '../../../components/ag-grid/GridFilterParams'
import { getGridQuery } from '../../../features/events/EventsGridQuery'
import {
  applyEventsGridState,
  EVENTS_FILTER_PREFIX,
  EVENTS_FILTERS_PARAM,
  EVENTS_SORT_PARAM,
  eventsGridStateCodec,
  parseEventsColumnState,
  parseEventsFilterModel,
  parseEventsSortModel,
  serializeEventsColumnState,
} from '../../../features/events/EventsGridState'
import { buildEventsWhere, toGraphQLDate } from '../../../features/events/useEventsPageState'
import { pruneEventTypeFilter } from '../../../features/events/pruneEventTypeFilter'

describe('EventsPage grid type filter', () => {
  it('preserves date-only URL filters in time zones west of UTC', () => {
    vi.stubEnv('TZ', 'America/Los_Angeles')
    try {
      expect(new Date('2026-01-01').getDate()).toBe(31)
      expect(toGraphQLDate('2026-01-01')).toBe('2026-01-01')
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('resolves a relative date before it reaches the server', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 9, 10, 15))
    try {
      expect(toGraphQLDate('now-7d')).toBe('2026-10-03')
    } finally {
      vi.useRealTimers()
    }
  })

  const endsOnOrAfter = (date: string) => ({
    or: [
      { endDate: { gte: date } },
      { and: [{ endDate: { eq: null } }, { startDate: { gte: date } }] },
    ],
  })

  it.each([
    ['To', '', '2026-10-31', { startDate: { lte: '2026-10-31' } }],
    ['From', '2026-10-01', '', endsOnOrAfter('2026-10-01')],
    [
      'From and To',
      '2026-10-01',
      '2026-10-31',
      { and: [endsOnOrAfter('2026-10-01'), { startDate: { lte: '2026-10-31' } }] },
    ],
  ])('keeps events without an end date in a range set by %s', (_, from, to, expected) => {
    expect(buildEventsWhere({ from, to, term: '' })).toEqual(expected)
  })

  it('sends selected event types to the server while retaining other filters', () => {
    const baseWhere = { name: { contains: 'service' } }
    const query = getGridQuery([], { type: { values: ['REPAIR', 'GOAL'] } }, baseWhere)

    expect(query.where).toEqual({
      and: [baseWhere, { type: { id: { in: ['REPAIR', 'GOAL'] } } }],
    })
  })

  it('keeps an empty selection as a filter that matches no types', () => {
    const query = getGridQuery([], { type: { values: [] } }, null)

    expect(query.where).toEqual({ type: { id: { in: [] } } })
  })

  it('round-trips grid filters as readable URL parameters and sorting without dropping other arguments', () => {
    const filterModel = { type: { values: ['REPAIR'] }, name: { filter: 'service' } }
    const sortModel = [{ colId: 'name', sort: 'desc' as const }]
    const params = applyEventsGridState(new URLSearchParams('view=table'), filterModel, sortModel)

    expect(params.get('view')).toBe('table')
    expect(params.get(`${EVENTS_FILTER_PREFIX}name.filter`)).toBe('service')
    expect(params.get(`${EVENTS_FILTER_PREFIX}type.values`)).toBe('REPAIR')
    expect(params.has(EVENTS_FILTERS_PARAM)).toBe(false)
    expect(
      [...params.keys()].filter((key) => key.startsWith(EVENTS_FILTER_PREFIX)).join('&'),
    ).not.toContain('%')
    expect(params.get(EVENTS_SORT_PARAM)).toBe(JSON.stringify(sortModel))
    expect(parseEventsFilterModel(params)).toEqual(filterModel)
    expect(parseEventsSortModel(params)).toEqual(sortModel)
  })

  it('ignores malformed and unsupported grid URL state', () => {
    const params = new URLSearchParams(
      `${EVENTS_FILTERS_PARAM}=%7Bbad&${EVENTS_SORT_PARAM}=%5B%7B%22colId%22%3A%22unknown%22%2C%22sort%22%3A%22asc%22%7D%5D`,
    )

    expect(parseEventsFilterModel(params)).toEqual({})
    expect(parseEventsSortModel(params)).toEqual([])
  })

  it('round-trips column order, widths, pinning and visibility without persisting sorting', () => {
    const serialized = serializeEventsColumnState([
      { colId: 'description', width: 420, hide: true, pinned: null },
      { colId: 'name', width: 300, hide: false, pinned: 'left' },
    ])

    expect(parseEventsColumnState(serialized)).toEqual([
      { colId: 'description', width: 420, hide: true, pinned: null },
      { colId: 'name', width: 300, hide: false, pinned: 'left' },
    ])
    expect(
      parseEventsColumnState(
        JSON.stringify([
          { colId: 'unknown', width: 400 },
          { colId: 'id', width: -1 },
        ]),
      ),
    ).toEqual([{ colId: 'id', width: 100 }])
  })

  it('uses server-supported description and tag filters and sorts', () => {
    expect(
      getGridQuery(
        [{ colId: 'description', sort: 'desc' }],
        {
          description: { filter: 'race', type: 'contains' },
          tags: { filter: 'spring', type: 'contains' },
        },
        null,
      ),
    ).toEqual({
      where: {
        and: [
          { description: { contains: 'race' } },
          { tags: { some: { name: { contains: 'spring' } } } },
        ],
      },
      order: [{ description: 'DESC' }, { id: 'ASC' }],
    })
  })

  it.each([
    ['equals', 'eq'],
    ['notEqual', 'neq'],
    ['contains', 'contains'],
    ['notContains', 'ncontains'],
    ['startsWith', 'startsWith'],
    ['endsWith', 'endsWith'],
  ])('translates the %s text filter to the backend operator', (type, operator) => {
    expect(getGridQuery([], { name: { filter: 'ride', type } }, null).where).toEqual({
      name: { [operator]: 'ride' },
    })
  })

  it.each([
    ['equals', { eq: '2026-03-10' }],
    ['notEqual', { neq: '2026-03-10' }],
    ['lessThan', { lt: '2026-03-10' }],
    ['greaterThan', { gt: '2026-03-10' }],
    ['inRange', { gte: '2026-03-10', lte: '2026-03-20' }],
  ])('translates the %s date filter to the backend operator', (type, expected) => {
    const filter = {
      type,
      dateFrom: '2026-03-10',
      ...(type === 'inRange' ? { dateTo: '2026-03-20' } : {}),
    }

    expect(getGridQuery([], { startDate: filter }, null).where).toEqual({
      startDate: expected,
    })
  })

  it('translates non-equality text operators for tag names', () => {
    expect(
      getGridQuery([], { tags: { filter: 'winter', type: 'notContains' } }, null).where,
    ).toEqual({ tags: { some: { name: { ncontains: 'winter' } } } })
  })

  it.each([
    ['blank', { or: [{ name: { eq: null } }, { name: { eq: '' } }] }],
    ['notBlank', { and: [{ name: { neq: null } }, { name: { neq: '' } }] }],
  ])('translates the %s text filter', (type, expected) => {
    expect(getGridQuery([], { name: { type } }, null).where).toEqual(expected)
  })

  it.each([
    ['blank', { startDate: { eq: null } }],
    ['notBlank', { startDate: { neq: null } }],
  ])('translates the %s date filter', (type, expected) => {
    expect(getGridQuery([], { startDate: { type } }, null).where).toEqual(expected)
  })

  it('sorts the type column by the type name', () => {
    expect(getGridQuery([{ colId: 'type', sort: 'asc' }], {}, null).order).toEqual([
      { type: { name: 'ASC' } },
      { id: 'ASC' },
    ])
  })

  it.each([
    ['keeps known types', ['a'], { type: { values: ['a'] } }],
    ['drops a deleted type', ['a', 'gone'], { type: { values: ['a'] } }],
    ['removes a filter of only deleted types', ['gone'], {}],
    ['keeps an empty selection', [], { type: { values: [] } }],
  ])('%s', (_, values, expected) => {
    expect(pruneEventTypeFilter({ type: { values } }, new Set(['a']))).toEqual(expected)
  })

  it('translates a tag blank filter to an empty tag collection', () => {
    expect(getGridQuery([], { tags: { type: 'blank' } }, null).where).toEqual({
      tags: { none: {} },
    })
  })

  it('does not send a backend clause for the default none filter', () => {
    const baseWhere = { name: { eq: 'Repair' } }
    expect(getGridQuery([], { name: { type: 'none' } }, baseWhere).where).toEqual(baseWhere)
    expect(getGridQuery([], { name: { type: 'none' } }, null).where).toBeNull()
  })

  it('clears only no-op filters and notifies the grid after clearing', async () => {
    const cleared: string[] = []
    let notified = false

    const didClear = await clearNoOpGridFilters(
      {
        name: { type: 'none' },
        startDate: { type: 'none' },
        description: { type: 'contains', filter: 'race' },
      },
      async (column) => {
        cleared.push(column)
      },
      () => {
        notified = true
      },
    )

    expect(didClear).toBe(true)
    expect(cleared).toEqual(['name', 'startDate'])
    expect(notified).toBe(true)
  })

  it('does not notify the grid when no no-op filters are present', async () => {
    const clearFilter = vi.fn()
    const notifyFilterChanged = vi.fn()

    const didClear = await clearNoOpGridFilters(
      { name: { type: 'contains', filter: 'race' } },
      clearFilter,
      notifyFilterChanged,
    )

    expect(didClear).toBe(false)
    expect(clearFilter).not.toHaveBeenCalled()
    expect(notifyFilterChanged).not.toHaveBeenCalled()
  })

  it('configures none as the default option for text filters and a relative date filter for dates', () => {
    const columns = createEventsColumnDefs({
      t: i18next.t,
      formatDate: (date) => date.toISOString(),
      emptyValue: '—',
      isDeleting: false,
      isUpdating: false,
      pinnedEventIds: new Set(),
      onDelete: () => {},
      onTogglePin: () => {},
      types: [],
      onCreateType: () => {},
      isCreatingType: false,
      tags: [],
      equipment: [],
      onCreateTag: () => {},
      isCreatingTag: false,
    })
    const textColumn = columns.find(({ field }) => field === 'name')
    const dateColumn = columns.find(({ field }) => field === 'startDate')
    const textParams = textColumn?.filterParams as {
      defaultOption?: string
      filterOptions?: { displayKey?: string; displayName?: string }[]
    }
    const dateParams = dateColumn?.filterParams as { namespace?: string }

    expect(textParams.defaultOption).toBe('none')
    expect(textParams.filterOptions?.[0]?.displayKey).toBe('none')
    expect(textParams.filterOptions?.[0]?.displayName).toBe('Kein Filter')
    expect(dateColumn?.filter).toBe(GridDateFilter)
    expect(dateParams.namespace).toBe('events')
  })

  it('round-trips the saved-view payload of filters, sorting and a column preset', () => {
    const view = {
      filters: {
        quick: 'ride',
        from: '2026-01-01',
        to: '',
        grid: { type: { values: ['REPAIR'] } },
      },
      sort: [{ colId: 'startDate', sort: 'desc' as const }],
      columns: [{ colId: 'name', width: 320, hide: false, pinned: null }],
    }
    const codec = eventsGridStateCodec.savedView

    expect(codec.parse(JSON.parse(JSON.stringify(codec.serialize(view))), 1)).toEqual(view)
  })

  it('rejects a malformed saved-view payload and drops unknown filters, sorts and columns', () => {
    const codec = eventsGridStateCodec.savedView

    expect(codec.parse(null, 1)).toBeNull()
    expect(codec.parse([], 1)).toBeNull()
    expect(codec.parse({ filters: { quick: '', from: '' } }, 1)).toBeNull()
    expect(
      codec.parse(
        {
          filters: { quick: '', from: '', to: '', grid: { unknown: { filter: 1 } } },
          sort: [{ colId: 'unknown', sort: 'asc' }],
          columns: [{ colId: 'unknown', width: 10 }],
        },
        1,
      ),
    ).toEqual({ filters: { quick: '', from: '', to: '', grid: {} }, sort: [] })
  })
})

describe('EventsPage relative date filters', () => {
  it('resolves relative dates to date-only values without a time zone shift', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 2, 1, 0, 30))
      expect(
        getGridQuery([], { startDate: { type: 'greaterThan', dateFrom: 'now-1d/d' } }, null).where,
      ).toEqual({ startDate: { gt: '2026-02-28' } })
      expect(
        getGridQuery(
          [],
          { endDate: { type: 'inRange', dateFrom: 'now-7d', dateTo: 'now/M' } },
          null,
        ).where,
      ).toEqual({ endDate: { gte: '2026-02-22', lte: '2026-03-01' } })
    } finally {
      vi.useRealTimers()
    }
  })
})
