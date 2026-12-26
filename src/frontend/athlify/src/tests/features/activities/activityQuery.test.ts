import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_FROM } from '../../../lib/period'
import {
  activityFilterModel,
  activityQueryVariables,
  applyActivityQuery,
  defaultActivitySort,
  parseActivityQuery,
  splitActivityFilterModel,
} from '../../../features/activities/activityQuery'

describe('activity query', () => {
  it('reads legacy and multi-column sorts and ignores unsupported columns', () => {
    expect(parseActivityQuery(new URLSearchParams('sort=-tss')).sort).toEqual([
      { colId: 'tss', sort: 'desc' },
    ])
    expect(parseActivityQuery(new URLSearchParams('sort=distance&sort=-time')).sort).toEqual([
      { colId: 'distance', sort: 'asc' },
      { colId: 'time', sort: 'desc' },
    ])
    expect(parseActivityQuery(new URLSearchParams('sort=bike')).sort).toEqual(defaultActivitySort)
  })

  it('writes column filters as readable parameters and reads their numbers back', () => {
    const gridFilters = {
      distance: { filterType: 'number', type: 'inRange', filter: 10, filterTo: 20 },
      name: { filterType: 'text', type: 'contains', filter: '42' },
      mood: { values: ['4'] },
    }
    const params = applyActivityQuery(new URLSearchParams(), {
      ...parseActivityQuery(new URLSearchParams()),
      gridFilters,
    })

    expect(params.has('gridFilters')).toBe(false)
    expect(params.get('filter.distance.filterTo')).toBe('20')
    expect(parseActivityQuery(params).gridFilters).toEqual(gridFilters)
  })

  it('reads the column filters that an older link holds as JSON', () => {
    const gridFilters = { distance: { type: 'greaterThan', filter: 10 } }
    const params = new URLSearchParams({ gridFilters: JSON.stringify(gridFilters) })

    expect(parseActivityQuery(params).gridFilters).toEqual(gridFilters)
  })

  it('round-trips external filters, column filters, sorting and keeps unrelated parameters', () => {
    const query = {
      filters: { typeIds: ['type-road'] },
      gridFilters: { description: { type: 'contains', filter: 'evening' } },
      quickFilter: 'ride',
      fromFilter: '2026-01-01',
      toFilter: '2026-01-31',
      sort: [
        { colId: 'effort', sort: 'desc' as const },
        { colId: 'distance', sort: 'asc' as const },
      ],
    }
    const params = applyActivityQuery(new URLSearchParams('view=table'), query)
    expect(parseActivityQuery(params)).toEqual(query)
    expect(params.get('view')).toBe('table')

    const reset = applyActivityQuery(params, {
      filters: {},
      gridFilters: {},
      quickFilter: '',
      fromFilter: DEFAULT_FROM,
      toFilter: '',
      sort: defaultActivitySort,
    })
    expect(reset.toString()).toBe('view=table')
  })

  it('maps every filter and sort into server query inputs with stable tie-breaking', () => {
    const query = {
      filters: { typeIds: ['type-road'], bikeIds: ['bike-1'] },
      gridFilters: {
        description: { type: 'contains', filter: 'morning' },
        distance: { type: 'greaterThan', filter: 20 },
      },
      quickFilter: 'ride',
      fromFilter: '',
      toFilter: '',
      sort: [
        { colId: 'heartRate', sort: 'asc' as const },
        { colId: 'distance', sort: 'desc' as const },
      ],
    }
    const variables = activityQueryVariables(query)
    expect(variables.where).toMatchObject({
      and: expect.arrayContaining([
        { type: { id: { in: ['type-road'] } }, bike: { id: { in: ['bike-1'] } } },
        { or: [{ name: { contains: 'ride' } }, { description: { contains: 'ride' } }] },
        { description: { contains: 'morning' } },
        { distance: { gt: 20 } },
      ]),
    })
    expect(variables.order).toEqual([
      { heartRateAverage: 'ASC' },
      { distance: 'DESC' },
      { id: 'DESC' },
    ])
  })

  it('maps the merge column filter to the activity source', () => {
    const where = (values: string[]) =>
      activityQueryVariables(
        parseActivityQuery(
          new URLSearchParams({ from: '', gridFilters: JSON.stringify({ merge: { values } }) }),
        ),
      ).where

    expect(where(['MERGED'])).toEqual({ source: { eq: 'MERGED' } })
    expect(where(['PLAIN'])).toEqual({ source: { neq: 'MERGED' } })
    expect(where(['MERGED', 'PLAIN'])).toBeUndefined()
  })

  it('converts an inclusive local date range to server-side DateTime bounds', () => {
    const variables = activityQueryVariables({
      filters: {},
      gridFilters: {},
      quickFilter: '',
      fromFilter: '2026-02-01',
      toFilter: '2026-02-28',
      sort: defaultActivitySort,
    })
    expect(variables.where).toEqual({
      and: [
        { date: { gte: new Date(2026, 1, 1).toISOString() } },
        {
          date: {
            lte: new Date(new Date(2026, 2, 1).getTime() - 1).toISOString(),
          },
        },
      ],
    })
  })

  it('maps date-column and numeric filters, ignoring incomplete numeric input', () => {
    const dateQuery = activityQueryVariables({
      filters: {},
      gridFilters: {
        date: { type: 'equals', dateFrom: '2026-02-01 00:00:00' },
        time: { type: 'inRange', filter: 1800, filterTo: 7200 },
      },
      quickFilter: '',
      fromFilter: '',
      toFilter: '',
      sort: defaultActivitySort,
    })
    expect(dateQuery.where).toEqual({
      and: [
        {
          date: {
            gte: new Date(2026, 1, 1).toISOString(),
            lte: new Date(new Date(2026, 1, 2).getTime() - 1).toISOString(),
          },
        },
        { time: { gte: 1800, lte: 7200 } },
      ],
    })

    expect(
      activityQueryVariables({
        filters: {},
        gridFilters: { distance: { type: 'equals', filter: '' } },
        quickFilter: '',
        fromFilter: '',
        toFilter: '',
        sort: defaultActivitySort,
      }).where,
    ).toBeUndefined()
  })

  it('splits AG Grid categorical filters into the compatible URL filters', () => {
    const split = splitActivityFilterModel({
      type: { values: ['type-road', 'type-indoor'] },
      bike: { values: ['bike-1'] },
      tags: { values: ['tag-1'] },
      wind: { values: ['1'] },
      description: { type: 'contains', filter: 'ride' },
    })
    expect(split.filters).toEqual({
      typeIds: ['type-road', 'type-indoor'],
      bikeIds: ['bike-1'],
      tagIds: ['tag-1'],
      winds: [1],
    })
    expect(split.gridFilters).toEqual({ description: { type: 'contains', filter: 'ride' } })
    expect(activityFilterModel({ ...split })).toEqual({
      type: { values: ['type-road', 'type-indoor'] },
      bike: { values: ['bike-1'] },
      tags: { values: ['tag-1'] },
      wind: { values: ['1'] },
      description: { type: 'contains', filter: 'ride' },
    })
  })

  it.each(['effort', 'mood', 'wind'])('sorts by %s', (column) => {
    const sort = parseActivityQuery(new URLSearchParams(`sort=-${column}`)).sort

    expect(sort).toEqual([{ colId: column, sort: 'desc' }])
  })

  it.each([
    [{ type: 'greaterThan', filter: 8 }, ['9', '10']],
    [{ type: 'inRange', filter: 2, filterTo: 3 }, ['2', '3']],
    [{ type: 'notBlank' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']],
  ])('shows a saved effort number filter %o as ticked steps', (effort, values) => {
    const model = activityFilterModel({ filters: {}, gridFilters: { effort } })

    expect(model.effort).toMatchObject({ values })
  })

  it('sends ticked efforts as numbers', () => {
    const query = parseActivityQuery(new URLSearchParams({ from: '' }))
    const variables = activityQueryVariables({
      ...query,
      gridFilters: { effort: { values: ['7', '10'] } },
    })

    expect(variables.where).toEqual({ effort: { in: [7, 10] } })
  })

  it('sends mood filters as numbers and reads old names', () => {
    expect(
      activityQueryVariables({
        filters: {},
        gridFilters: { mood: { values: ['4', 'VERY_GOOD'] } },
        quickFilter: '',
        fromFilter: '',
        toFilter: '',
        sort: defaultActivitySort,
      }).where,
    ).toEqual({
      mood: { in: [4, 5] },
    })
    expect(
      activityFilterModel({ filters: {}, gridFilters: { mood: { values: ['GOOD'] } } }),
    ).toEqual({
      mood: { values: ['4'] },
    })
  })
})

describe('relative dates', () => {
  afterEach(() => vi.useRealTimers())

  const query = {
    filters: {},
    quickFilter: '',
    sort: defaultActivitySort,
  }

  it('resolves the from and to filters against the current time', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 9, 10, 15))
    const variables = () =>
      activityQueryVariables({
        ...query,
        gridFilters: {},
        fromFilter: 'now-7d/d',
        toFilter: 'now/d',
      })
    expect(variables().where).toEqual({
      and: [
        { date: { gte: new Date(2026, 9, 3).toISOString() } },
        { date: { lte: new Date(new Date(2026, 9, 11).getTime() - 1).toISOString() } },
      ],
    })
    vi.setSystemTime(new Date(2026, 9, 20, 8))
    expect(variables().where).toEqual({
      and: [
        { date: { gte: new Date(2026, 9, 13).toISOString() } },
        { date: { lte: new Date(new Date(2026, 9, 21).getTime() - 1).toISOString() } },
      ],
    })
  })

  it('resolves a relative date column filter', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 9, 10, 15))
    const variables = activityQueryVariables({
      ...query,
      gridFilters: { date: { type: 'greaterThan', dateFrom: 'now-1M/M' } },
      fromFilter: '',
      toFilter: '',
    })
    expect(variables.where).toEqual({
      date: { gt: new Date(new Date(2026, 8, 2).getTime() - 1).toISOString() },
    })
  })

  it('ignores an invalid relative date', () => {
    const variables = activityQueryVariables({
      ...query,
      gridFilters: {},
      fromFilter: 'now-3x',
      toFilter: '',
    })
    expect(variables.where).toBeUndefined()
  })
})
