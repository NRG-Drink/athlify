import {
  AllCommunityModule,
  createGrid,
  InfiniteRowModelModule,
  ModuleRegistry,
  type IDatasource,
  type IGetRowsParams,
} from 'ag-grid-community'
import { afterEach, expect, it, vi } from 'vitest'
import {
  CursorInfiniteDatasource,
  type CursorPage,
} from '../../../features/events/CursorInfiniteDatasource'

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
