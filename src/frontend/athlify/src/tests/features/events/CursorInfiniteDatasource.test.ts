import {
  type IGetRowsParams,
  AllCommunityModule,
  createGrid,
  InfiniteRowModelModule,
  ModuleRegistry,
  type IDatasource,
} from 'ag-grid-community'
import { expect, it, vi, afterEach, describe } from 'vitest'
import {
  CursorInfiniteDatasource,
  type CursorPage,
} from '../../../features/events/CursorInfiniteDatasource'

type Query = { search: string }

function createParams(
  startRow: number,
  successCallback: (rowsThisBlock: string[], lastRow?: number) => void,
  failCallback: () => void = vi.fn(),
): IGetRowsParams<string> {
  return {
    startRow,
    endRow: startRow + 20,
    sortModel: [],
    filterModel: {},
    successCallback,
    failCallback,
    api: {} as unknown as IGetRowsParams<string>['api'],
    context: undefined,
  }
}

it('ignores a pending request and its cursor after reset', async () => {
  let resolveStalePage!: (page: CursorPage<string>) => void
  const stalePage = new Promise<CursorPage<string>>((resolve) => {
    resolveStalePage = resolve
  })
  const firstFreshPage: CursorPage<string> = {
    rows: ['fresh page 1'],
    totalCount: 21,
    endCursor: 'fresh-cursor',
    hasNextPage: true,
  }
  const secondFreshPage: CursorPage<string> = {
    rows: ['fresh page 2'],
    totalCount: 21,
    endCursor: null,
    hasNextPage: false,
  }
  let requestCount = 0
  const fetchPage = vi.fn((_first: number, after: string | null) => {
    if (requestCount++ === 0) return stalePage
    return Promise.resolve(after === null ? firstFreshPage : secondFreshPage)
  })
  const onLoadFailed = vi.fn()
  const onLoadStateChange = vi.fn()
  const onResultCountChange = vi.fn()
  const query = { search: '' }
  const datasource = new CursorInfiniteDatasource<string, Query>({
    pageSize: 20,
    initialQuery: query,
    getQuery: () => query,
    fetchPage,
    onLoadFailed,
    onLoadStateChange,
    onResultCountChange,
  })
  const staleSuccess = vi.fn()
  const staleFail = vi.fn()

  datasource.getRows(createParams(0, staleSuccess, staleFail))
  await vi.waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(1))

  datasource.reset()
  resolveStalePage({
    rows: ['stale page'],
    totalCount: 99,
    endCursor: 'stale-cursor',
    hasNextPage: true,
  })
  await vi.waitFor(() => expect(onLoadStateChange).toHaveBeenLastCalledWith(false))

  expect(staleSuccess).not.toHaveBeenCalled()
  expect(staleFail).toHaveBeenCalledOnce()
  expect(onLoadFailed).not.toHaveBeenCalled()
  expect(onResultCountChange).not.toHaveBeenCalled()
  expect(datasource.rowCount).toBe(0)

  const freshSuccess = vi.fn()
  datasource.getRows(createParams(20, freshSuccess))
  await vi.waitFor(() => expect(freshSuccess).toHaveBeenCalledOnce())

  expect(fetchPage.mock.calls.map(([, after]) => after)).toEqual([null, null, 'fresh-cursor'])
  expect(freshSuccess).toHaveBeenCalledWith(['fresh page 2'], 21)
  expect(datasource.rowCount).toBe(21)
})

it('serves a remounted grid after the previous grid destroyed the datasource', async () => {
  let resolveStalePage!: (page: CursorPage<string>) => void
  const stalePage = new Promise<CursorPage<string>>((resolve) => {
    resolveStalePage = resolve
  })
  let requestCount = 0
  const fetchPage = vi.fn(() => {
    if (requestCount++ === 0) return stalePage
    return Promise.resolve<CursorPage<string>>({
      rows: ['fresh row'],
      totalCount: 1,
      endCursor: null,
      hasNextPage: false,
    })
  })
  const query = { search: '' }
  const onLoadStateChange = vi.fn()
  const datasource = new CursorInfiniteDatasource<string, Query>({
    pageSize: 20,
    initialQuery: query,
    getQuery: () => query,
    fetchPage,
    onLoadFailed: vi.fn(),
    onLoadStateChange,
  })
  const staleSuccess = vi.fn()
  const staleFail = vi.fn()

  datasource.getRows(createParams(0, staleSuccess, staleFail))
  await vi.waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(1))

  datasource.destroy()
  resolveStalePage({ rows: ['stale row'], totalCount: 9, endCursor: null, hasNextPage: false })

  const freshSuccess = vi.fn()
  datasource.getRows(createParams(0, freshSuccess))
  await vi.waitFor(() => expect(freshSuccess).toHaveBeenCalledOnce())

  expect(staleSuccess).not.toHaveBeenCalled()
  expect(staleFail).toHaveBeenCalledOnce()
  expect(freshSuccess).toHaveBeenCalledWith(['fresh row'], 1)
  expect(onLoadStateChange).toHaveBeenLastCalledWith(false)
})

describe('CursorInfiniteDatasource with a real grid', () => {
  ModuleRegistry.registerModules([AllCommunityModule, InfiniteRowModelModule])

  type Row = { name: string }

  const page = (name: string): CursorPage<Row> => ({
    rows: [{ name }],
    totalCount: 1,
    endCursor: null,
    hasNextPage: false,
  })

  const grids: HTMLElement[] = []
  afterEach(() => grids.splice(0).forEach((element) => element.remove()))

  it('serves the grid again after a reload that made two in-flight requests stale', async () => {
    const pending: Array<(value: CursorPage<Row>) => void> = []
    const fetchPage = vi.fn(
      () =>
        new Promise<CursorPage<Row>>((resolve) => {
          pending.push(resolve)
        }),
    )
    const source = new CursorInfiniteDatasource<Row, { search: string }>({
      pageSize: 20,
      initialQuery: { search: '' },
      getQuery: () => ({ search: '' }),
      fetchPage,
      onLoadFailed: vi.fn(),
      onLoadStateChange: vi.fn(),
    })
    const getRows = vi.fn((params: IGetRowsParams<Row>) => source.getRows(params))
    const datasource: IDatasource = { getRows, destroy: () => source.destroy() }
    const element = document.createElement('div')
    document.body.append(element)
    grids.push(element)
    const api = createGrid<Row>(element, {
      rowModelType: 'infinite',
      columnDefs: [{ field: 'name' }],
      cacheBlockSize: 20,
      datasource,
    })

    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1))
    api.refreshInfiniteCache()
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2))

    source.reset()
    api.refreshInfiniteCache()
    pending[0]!(page('stale'))

    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(3), { timeout: 2000 })
    await vi.waitFor(() => expect(pending.length).toBeGreaterThan(1))
    pending.at(-1)!(page('fresh'))

    await vi.waitFor(() => expect(api.getDisplayedRowCount()).toBe(1))
    await vi.waitFor(() => expect(api.getDisplayedRowAtIndex(0)?.data?.name).toBe('fresh'))
  })
})

it('sends one request for a block that is asked for twice while it loads', async () => {
  let resolvePage!: (page: CursorPage<string>) => void
  const fetchPage = vi.fn(
    () =>
      new Promise<CursorPage<string>>((resolve) => {
        resolvePage = resolve
      }),
  )
  const datasource = new CursorInfiniteDatasource<string, Query>({
    pageSize: 20,
    initialQuery: { search: '' },
    getQuery: () => ({ search: 'ride' }),
    fetchPage,
    onLoadFailed: vi.fn(),
    onLoadStateChange: vi.fn(),
  })
  const first = vi.fn()
  const second = vi.fn()

  datasource.getRows(createParams(0, first))
  datasource.getRows(createParams(0, second))
  await vi.waitFor(() => expect(fetchPage).toHaveBeenCalled())
  resolvePage({ rows: ['row'], totalCount: 1, endCursor: null, hasNextPage: false })

  await vi.waitFor(() => expect(second).toHaveBeenCalledWith(['row'], 1))
  expect(first).toHaveBeenCalledWith(['row'], 1)
  expect(fetchPage).toHaveBeenCalledTimes(1)
})
