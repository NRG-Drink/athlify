import { act, renderHook, waitFor } from '@testing-library/react'
import { useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EVENTS_COLUMN_STORAGE_KEY } from '../../features/events/EventsGridState'
import { useEventsPageState } from '../../features/events/useEventsPageState'
import { relayHookWrapper, type Handler } from '../utils/relay'
import { createSavedViewsServer, SAVE_SAVED_VIEW } from '../utils/savedViews'

const columns = [{ colId: 'name', width: 200 }]
const sort = JSON.stringify([{ colId: 'name', sort: 'asc' }])

function renderState(url = '/', handler: Handler = createSavedViewsServer().handle) {
  const { wrapper, calls } = relayHookWrapper(handler, { path: url })
  const rendered = renderHook(
    () => ({ state: useEventsPageState(), search: useLocation().search }),
    { wrapper },
  )
  return { ...rendered, calls }
}

async function renderLoaded(url = '/', handler?: Handler) {
  const rendered = renderState(url, handler)
  await waitFor(() => expect(rendered.result.current.state.views.status).toBe('ready'))
  return rendered
}

const params = (search: string) => new URLSearchParams(search)

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('useGridPageState', () => {
  it('writes the to date into the URL and removes it again when emptied', async () => {
    const { result } = renderState()

    act(() => result.current.state.filters.onToFilterChange('2026-02-01'))
    await waitFor(() => expect(params(result.current.search).get('to')).toBe('2026-02-01'))

    act(() => result.current.state.filters.onToFilterChange(''))
    await waitFor(() => expect(params(result.current.search).has('to')).toBe(false))
  })

  it('resets the filters but keeps the sort', async () => {
    const { result } = renderState(
      `/?${new URLSearchParams({ q: 'run', from: '2026-01-01', gridSort: sort })}`,
    )

    act(() => result.current.state.filters.onResetFilters())

    await waitFor(() => expect(params(result.current.search).has('q')).toBe(false))
    expect(params(result.current.search).has('from')).toBe(false)
    expect(params(result.current.search).get('gridSort')).toBe(sort)
  })

  it('resets the table, its stored columns and the sort', async () => {
    localStorage.setItem(EVENTS_COLUMN_STORAGE_KEY, JSON.stringify(columns))
    const { result } = renderState(`/?${new URLSearchParams({ q: 'run', gridSort: sort })}`)

    act(() => result.current.state.filters.onResetTable())

    await waitFor(() => expect(result.current.search).toBe(''))
    expect(localStorage.getItem(EVENTS_COLUMN_STORAGE_KEY)).toBeNull()
    expect(result.current.state.resetTableVersion).toBe(1)
  })

  it('still resets the table when the stored columns cannot be removed', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { result } = renderState('/?q=run')

    act(() => result.current.state.filters.onResetTable())

    await waitFor(() => expect(result.current.search).toBe(''))
    expect(log).toHaveBeenCalled()
  })

  it('saves, applies and deletes a view on the server', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/?q=run&from=2026-01-01', server.handle)
    act(() => result.current.state.onColumnStateChange(columns))

    let saved = false
    await act(async () => {
      saved = await result.current.state.views.onSave('  Runs  ')
    })
    expect(saved).toBe(true)
    expect(server.of('EVENTS')).toMatchObject([
      {
        name: 'Runs',
        version: 1,
        data: { filters: { quick: 'run', from: '2026-01-01' }, columns },
      },
    ])
    await waitFor(() => expect(result.current.state.views.selectedId).not.toBe(''))

    act(() => result.current.state.filters.onResetFilters())
    await waitFor(() => expect(result.current.state.views.selectedId).toBe(''))

    act(() => result.current.state.views.onApply(result.current.state.views.items[0]!.id))
    await waitFor(() => expect(params(result.current.search).get('q')).toBe('run'))
    expect(params(result.current.search).get('from')).toBe('2026-01-01')

    await act(async () => {
      await result.current.state.views.onDelete()
    })
    expect(result.current.state.views.items).toEqual([])
    expect(server.of('EVENTS')).toEqual([])
  })

  it('loads the saved views of its own scope', async () => {
    const server = createSavedViewsServer([
      {
        id: 'SavedView:1',
        scope: 'EVENTS',
        name: 'Repairs',
        version: 1,
        data: { filters: { quick: 'repair', from: '', to: '', grid: {} }, sort: [], columns },
      },
      { id: 'SavedView:2', scope: 'BODY_STATS', name: 'Weight', version: 1, data: {} },
    ])

    const { result } = await renderLoaded('/', server.handle)

    expect(result.current.state.views.items.map(({ name }) => name)).toEqual(['Repairs'])
  })

  it('does not save a view without columns', async () => {
    const { result, calls } = await renderLoaded()

    await act(async () => {
      expect(await result.current.state.views.onSave('Runs')).toBe(false)
    })

    expect(calls(SAVE_SAVED_VIEW)).toEqual([])
  })

  it('does not save an empty or duplicate view name', async () => {
    const { result, calls } = await renderLoaded()
    act(() => result.current.state.onColumnStateChange(columns))

    await act(async () => {
      await result.current.state.views.onSave('   ')
    })
    await act(async () => {
      await result.current.state.views.onSave('Runs')
    })
    await act(async () => {
      await result.current.state.views.onSave('runs')
    })

    expect(result.current.state.views.items).toHaveLength(1)
    expect(calls(SAVE_SAVED_VIEW)).toHaveLength(1)
  })

  it('ignores applying or deleting a view that does not exist', async () => {
    const { result } = await renderLoaded('/?q=run')

    act(() => result.current.state.views.onApply('missing'))
    await act(async () => {
      expect(await result.current.state.views.onDelete()).toBe(false)
    })

    expect(params(result.current.search).get('q')).toBe('run')
  })

  it('reports a load failure and loads again on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const server = createSavedViewsServer()
    let fail = true
    const { result } = renderState('/', (operation, variables) => {
      if (fail) return Promise.reject(new Error('offline'))
      return server.handle(operation, variables)
    })

    await waitFor(() => expect(result.current.state.views.status).toBe('error'))
    expect(result.current.state.views.items).toEqual([])

    fail = false
    act(() => result.current.state.views.onRetry())

    await waitFor(() => expect(result.current.state.views.status).toBe('ready'))
  })

  it('reports a failed save and keeps the views unchanged', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/', (operation, variables) =>
      operation === SAVE_SAVED_VIEW
        ? { data: null, errors: [{ message: 'server text', extensions: { code: 'X' } }] }
        : server.handle(operation, variables),
    )
    act(() => result.current.state.onColumnStateChange(columns))

    await act(async () => {
      expect(await result.current.state.views.onSave('Runs')).toBe(false)
    })

    expect(result.current.state.views.changeError).toBe('save')
    expect(result.current.state.views.items).toEqual([])
  })
})
