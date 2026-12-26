import { act, renderHook, waitFor, render } from '@testing-library/react'
import { useLocation, createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest'
import { EVENTS_COLUMN_STORAGE_KEY } from '../../features/events/EventsGridState'
import { useEventsPageState } from '../../features/events/useEventsPageState'
import { relayHookWrapper, type Handler, createTestEnvironment } from '../utils/relay'
import { createSavedViewsServer, REORDER_SAVED_VIEWS, SAVE_SAVED_VIEW } from '../utils/savedViews'
import { RelayEnvironmentProvider } from 'react-relay'

const columns = [{ colId: 'name', width: 200 }]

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

  it('counts the filtered columns', () => {
    const gridFilters = JSON.stringify({ name: { filter: 'Lauf', type: 'contains' } })
    const { result } = renderState(`/?${new URLSearchParams({ gridFilters })}`)

    expect(result.current.state.filters.columnFilterIds).toHaveLength(1)
  })

  it('resets the filters and the time range but keeps the sort', async () => {
    const { result } = renderState(
      `/?${new URLSearchParams({ q: 'run', from: '2026-01-01', sort: 'name' })}`,
    )

    act(() => result.current.state.filters.onResetFilters())

    await waitFor(() => expect(params(result.current.search).has('q')).toBe(false))
    expect(params(result.current.search).has('from')).toBe(false)
    expect(params(result.current.search).get('sort')).toBe('name')
  })

  it('resets the table, its stored columns and the sort', async () => {
    localStorage.setItem(EVENTS_COLUMN_STORAGE_KEY, JSON.stringify(columns))
    const { result } = renderState(`/?${new URLSearchParams({ q: 'run', sort: 'name' })}`)

    act(() => result.current.state.views.onApply(''))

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

    act(() => result.current.state.views.onApply(''))

    await waitFor(() => expect(result.current.search).toBe(''))
    expect(log).toHaveBeenCalled()
  })

  it('saves, applies and deletes a view on the server', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/?q=run&from=2026-01-01', server.handle)
    act(() => result.current.state.onColumnStateChange(columns))

    let saved = false
    await act(async () => {
      saved = await result.current.state.views.onCreate('  Runs  ')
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
    expect(result.current.state.views.isModified).toBe(false)

    act(() => result.current.state.filters.onResetFilters())
    await waitFor(() => expect(result.current.state.views.isModified).toBe(true))
    expect(result.current.state.views.selectedId).not.toBe('')

    act(() => result.current.state.views.onApply(result.current.state.views.items[0]!.id))
    expect(result.current.state.views.isModified).toBe(true)
    act(() => result.current.state.views.onDiscard())
    await waitFor(() => expect(params(result.current.search).get('q')).toBe('run'))
    expect(params(result.current.search).get('from')).toBe('2026-01-01')

    await act(async () => {
      await result.current.state.views.onDelete()
    })
    expect(result.current.state.views.items).toEqual([])
    expect(server.of('EVENTS')).toEqual([])
  })

  it('saves the changed state under the selected view, renames it and keeps it selected', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/?q=run', server.handle)
    act(() => result.current.state.onColumnStateChange(columns))
    await act(async () => {
      await result.current.state.views.onCreate('Runs')
    })
    const id = result.current.state.views.selectedId
    expect(id).not.toBe('')

    act(() => result.current.state.filters.onToFilterChange('2026-03-01'))
    await waitFor(() => expect(result.current.state.views.isModified).toBe(true))
    expect(server.of('EVENTS')[0]).toMatchObject({ data: { filters: { to: '' } } })

    await act(async () => {
      expect(await result.current.state.views.onSave()).toBe(true)
    })
    await act(async () => {
      expect(await result.current.state.views.onRename('  Long runs ')).toBe(true)
    })

    expect(server.of('EVENTS')[0]).toMatchObject({
      name: 'Long runs',
      data: { filters: { quick: 'run', to: '2026-03-01' } },
    })
    expect(result.current.state.views.selectedId).toBe(id)
    expect(result.current.state.views.isModified).toBe(false)
    expect(result.current.state.views.notice).toBe('updated')
  })

  it('does not rename to a name another view has, or save without a selection', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/', server.handle)
    act(() => result.current.state.onColumnStateChange(columns))
    await act(async () => {
      await result.current.state.views.onCreate('Runs')
      await result.current.state.views.onCreate('Rides')
    })

    await act(async () => {
      expect(await result.current.state.views.onRename('runs')).toBe(false)
    })
    expect(server.of('EVENTS').map(({ name }) => name)).toEqual(['Runs', 'Rides'])

    act(() => result.current.state.views.onApply(''))
    await act(async () => {
      expect(await result.current.state.views.onRename('Other')).toBe(false)
      expect(await result.current.state.views.onSave()).toBe(false)
    })
  })

  it('copies the stored view, selects the copy and keeps the changed page state', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/?q=run', server.handle)
    act(() => result.current.state.onColumnStateChange(columns))
    await act(async () => {
      await result.current.state.views.onCreate('Runs')
    })
    act(() => result.current.state.filters.onToFilterChange('2026-03-01'))
    await waitFor(() => expect(result.current.state.views.isModified).toBe(true))
    const original = result.current.state.views.selectedId

    await act(async () => {
      expect(await result.current.state.views.onCopy()).toBe(true)
    })

    expect(server.of('EVENTS').map(({ name }) => name)).toEqual(['Runs', 'Runs (Kopie)'])
    expect(server.of('EVENTS')[1]).toMatchObject({ data: { filters: { quick: 'run', to: '' } } })
    expect(result.current.state.views.selectedId).not.toBe(original)
    expect(result.current.state.views.notice).toBe('copied')
  })

  it('restores the stored values of the selected view', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/?q=run', server.handle)
    act(() => result.current.state.onColumnStateChange(columns))
    await act(async () => {
      await result.current.state.views.onCreate('Runs')
    })
    act(() => result.current.state.filters.onToFilterChange('2026-03-01'))
    await waitFor(() => expect(result.current.state.views.isModified).toBe(true))
    const id = result.current.state.views.selectedId

    act(() => result.current.state.views.onApply(id))
    expect(result.current.state.views.isModified).toBe(true)
    act(() => result.current.state.views.onDiscard())

    await waitFor(() => expect(params(result.current.search).has('to')).toBe(false))
    expect(result.current.state.views.selectedId).toBe(id)
    expect(result.current.state.views.isModified).toBe(false)
  })

  it('chooses no view and resets the filters and the table', async () => {
    const server = createSavedViewsServer()
    const { result } = await renderLoaded('/?q=run&from=2026-01-01', server.handle)
    act(() => result.current.state.onColumnStateChange(columns))
    await act(async () => {
      await result.current.state.views.onCreate('Runs')
    })

    act(() => result.current.state.views.onApply(''))

    await waitFor(() => expect(result.current.search).toBe(''))
    expect(result.current.state.views.selectedId).toBe('')
    expect(result.current.state.views.isModified).toBe(false)
    expect(result.current.state.resetTableVersion).toBe(1)
    expect(server.of('EVENTS')).toHaveLength(1)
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
      expect(await result.current.state.views.onCreate('Runs')).toBe(false)
    })

    expect(calls(SAVE_SAVED_VIEW)).toEqual([])
  })

  it('does not save an empty or duplicate view name', async () => {
    const { result, calls } = await renderLoaded()
    act(() => result.current.state.onColumnStateChange(columns))

    await act(async () => {
      await result.current.state.views.onCreate('   ')
    })
    await act(async () => {
      await result.current.state.views.onCreate('Runs')
    })
    await act(async () => {
      await result.current.state.views.onCreate('runs')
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
      expect(await result.current.state.views.onCreate('Runs')).toBe(false)
    })

    expect(result.current.state.views.changeError).toBe('save')
    expect(result.current.state.views.items).toEqual([])
  })
})

describe('undo of view actions', () => {
  /** Two views, "Runs" (q=run) and "Rides" (q=ride), with "Rides" chosen. */
  async function renderTwoViews(handler?: Handler, server = createSavedViewsServer()) {
    const rendered = await renderLoaded('/?q=run', handler ?? server.handle)
    const { result } = rendered
    act(() => result.current.state.onColumnStateChange(columns))
    await act(async () => {
      await result.current.state.views.onCreate('Runs')
    })
    act(() => result.current.state.filters.onQuickFilterChange('ride'))
    await waitFor(() => expect(params(result.current.search).get('q')).toBe('ride'))
    await act(async () => {
      await result.current.state.views.onCreate('Rides')
    })
    const [runs, rides] = result.current.state.views.items
    return { ...rendered, server, runs: runs!, rides: rides! }
  }

  const change = async (result: Awaited<ReturnType<typeof renderTwoViews>>['result']) => {
    act(() => result.current.state.filters.onToFilterChange('2026-03-01'))
    await waitFor(() => expect(result.current.state.views.isModified).toBe(true))
  }

  const undo = async (result: Awaited<ReturnType<typeof renderTwoViews>>['result']) => {
    await act(async () => {
      await result.current.state.views.onUndo()
    })
  }

  it('never shows the view being applied as changed', async () => {
    const server = createSavedViewsServer()
    const shown: { selectedId: string; isModified: boolean }[] = []
    const { wrapper } = relayHookWrapper(server.handle, { path: '/?q=run' })
    const { result } = renderHook(
      () => {
        const state = useEventsPageState()
        shown.push({ selectedId: state.views.selectedId, isModified: state.views.isModified })
        return state
      },
      { wrapper },
    )
    await waitFor(() => expect(result.current.views.status).toBe('ready'))
    act(() => result.current.onColumnStateChange(columns))
    await act(async () => {
      await result.current.views.onCreate('Runs')
    })
    act(() => result.current.filters.onToFilterChange('2026-03-01'))
    await act(async () => {
      await result.current.views.onCreate('Later')
    })
    const [runs, later] = result.current.views.items
    shown.length = 0

    act(() => result.current.views.onApply(runs!.id))
    act(() => result.current.views.onApply(later!.id))
    act(() => result.current.views.onApply(''))

    expect(result.current.views.selectedId).toBe('')
    expect(shown.filter(({ isModified }) => isModified)).toEqual([])
  })

  it('shows the last of two clicks that follow before the first is shown', async () => {
    const { result, runs, rides } = await renderTwoViews()

    act(() => {
      result.current.state.views.onApply(runs.id)
      result.current.state.views.onApply(rides.id)
    })

    expect(result.current.state.views.selectedId).toBe(rides.id)
    await waitFor(() => expect(params(result.current.search).get('q')).toBe('ride'))
  })

  it('asks before it leaves a changed view, and stays on cancel', async () => {
    const { result, runs, rides } = await renderTwoViews()
    await change(result)

    act(() => result.current.state.views.onApply(runs.id))

    expect(result.current.state.views.switchQuestion).toMatchObject({ name: 'Rides' })
    expect(result.current.state.views.selectedId).toBe(rides.id)
    act(() => result.current.state.views.onStay())
    expect(result.current.state.views.switchQuestion).toBeNull()
    expect(params(result.current.search).get('to')).toBe('2026-03-01')
  })

  it('saves the changes and then switches', async () => {
    const { result, server, runs } = await renderTwoViews()
    await change(result)
    act(() => result.current.state.views.onApply(runs.id))

    await act(async () => {
      await result.current.state.views.onSaveAndSwitch()
    })

    expect(server.of('EVENTS')[1]).toMatchObject({ data: { filters: { to: '2026-03-01' } } })
    await waitFor(() => expect(params(result.current.search).get('q')).toBe('run'))
    expect(result.current.state.views.selectedId).toBe(runs.id)
    expect(result.current.state.views.undo).toEqual({ kind: 'save', name: 'Rides' })
  })

  it('switches without the changes and offers no undo for them', async () => {
    const { result, server, runs } = await renderTwoViews()
    await change(result)
    act(() => result.current.state.views.onApply(runs.id))

    act(() => result.current.state.views.onDiscardAndSwitch())

    await waitFor(() => expect(params(result.current.search).get('q')).toBe('run'))
    expect(result.current.state.views.selectedId).toBe(runs.id)
    expect(server.of('EVENTS')[1]).toMatchObject({ data: { filters: { to: '' } } })
    expect(result.current.state.views.undo).toBeNull()
  })

  it('offers no undo after a switch that loses nothing', async () => {
    const { result, runs } = await renderTwoViews()

    act(() => result.current.state.views.onApply(runs.id))

    expect(result.current.state.views.undo).toBeNull()
  })

  it('brings back filters that belonged to no view', async () => {
    const { result, runs } = await renderTwoViews()
    act(() => result.current.state.views.onApply(''))
    // A grid reports its columns again after the reset.
    act(() => result.current.state.onColumnStateChange(columns))
    act(() => result.current.state.filters.onToFilterChange('2026-04-01'))
    await waitFor(() => expect(params(result.current.search).get('to')).toBe('2026-04-01'))

    act(() => result.current.state.views.onApply(runs.id))
    expect(result.current.state.views.undo).toEqual({ kind: 'switch', name: '' })
    await undo(result)

    await waitFor(() => expect(params(result.current.search).get('to')).toBe('2026-04-01'))
    expect(result.current.state.views.selectedId).toBe('')
  })

  it('asks before "no view" drops the changes to a view', async () => {
    const { result, rides } = await renderTwoViews()
    await change(result)

    act(() => result.current.state.views.onApply(''))

    expect(result.current.state.views.switchQuestion).toMatchObject({ name: 'Rides' })
    expect(result.current.state.views.selectedId).toBe(rides.id)
  })

  it('brings discarded changes back', async () => {
    const { result } = await renderTwoViews()
    await change(result)

    act(() => result.current.state.views.onDiscard())
    await waitFor(() => expect(params(result.current.search).has('to')).toBe(false))
    expect(result.current.state.views.undo).toEqual({ kind: 'discard', name: 'Rides' })
    await undo(result)

    await waitFor(() => expect(params(result.current.search).get('to')).toBe('2026-03-01'))
  })

  it('writes the old payload back after a save', async () => {
    const { result, server } = await renderTwoViews()
    await change(result)

    await act(async () => {
      await result.current.state.views.onSave()
    })
    expect(server.of('EVENTS')[1]).toMatchObject({ data: { filters: { to: '2026-03-01' } } })
    expect(result.current.state.views.undo).toEqual({ kind: 'save', name: 'Rides' })

    await undo(result)

    expect(server.of('EVENTS')[1]).toMatchObject({ data: { filters: { to: '' } } })
    expect(result.current.state.views.isModified).toBe(true)
    expect(result.current.state.views.undo).toBeNull()
  })

  it('stores a deleted view again and chooses it', async () => {
    const { result, server, rides } = await renderTwoViews()
    const stored = server.of('EVENTS')[1]!.data

    await act(async () => {
      await result.current.state.views.onDelete()
    })
    expect(result.current.state.views.undo).toEqual({ kind: 'delete', name: rides.name })
    await undo(result)

    expect(server.of('EVENTS')[1]).toMatchObject({ name: 'Rides', data: stored })
    await waitFor(() => expect(result.current.state.views.selectedId).not.toBe(''))
    expect(result.current.state.views.undo).toBeNull()
  })

  it('colours a view without saving or dropping its unsaved changes', async () => {
    const { result, server, rides } = await renderTwoViews()
    await change(result)

    await act(async () => {
      await result.current.state.views.onRecolor(rides.id, 'RED')
    })

    expect(server.of('EVENTS')[1]).toMatchObject({ color: 'RED', data: { filters: { to: '' } } })
    expect(result.current.state.views.isModified).toBe(true)
  })

  it('keeps the colour in a copy and when a delete is taken back', async () => {
    const { result, server, rides } = await renderTwoViews()
    const colorsOfRides = () =>
      server
        .of('EVENTS')
        .filter(({ name }) => name.startsWith('Rides'))
        .map(({ color }) => color)
    await act(async () => {
      await result.current.state.views.onRecolor(rides.id, 'RED')
    })

    await act(async () => {
      await result.current.state.views.onCopy()
    })
    expect(colorsOfRides()).toEqual(['RED', 'RED'])

    await act(async () => {
      await result.current.state.views.onDelete()
    })
    expect(colorsOfRides()).toEqual(['RED'])
    await undo(result)

    expect(colorsOfRides()).toEqual(['RED', 'RED'])
  })

  const names = (views: readonly { name: string }[]) => views.map(({ name }) => name)

  it('puts a deleted view back where it was', async () => {
    const { result, server, runs } = await renderTwoViews()
    act(() => result.current.state.views.onApply(runs.id))
    await act(async () => {
      await result.current.state.views.onDelete()
    })

    await undo(result)

    await waitFor(() => expect(names(server.of('EVENTS'))).toEqual(['Runs', 'Rides']))
    expect(names(result.current.state.views.items)).toEqual(['Runs', 'Rides'])
  })

  it('shows a new order at once and stores one order after the other', async () => {
    const server = createSavedViewsServer()
    const sent: unknown[] = []
    const { result, runs, rides } = await renderTwoViews((operation, variables) => {
      if (operation === REORDER_SAVED_VIEWS) sent.push(variables.ids)
      return server.handle(operation, variables)
    }, server)

    let stored: Promise<boolean[]>
    act(() => {
      stored = Promise.all([
        result.current.state.views.onReorder([rides.id, runs.id]),
        result.current.state.views.onReorder([runs.id, rides.id]),
      ])
    })
    expect(names(result.current.state.views.items)).toEqual(['Runs', 'Rides'])
    await act(async () => {
      expect(await stored).toEqual([true, true])
    })

    expect(sent).toEqual([
      [rides.id, runs.id],
      [runs.id, rides.id],
    ])
    expect(names(server.of('EVENTS'))).toEqual(['Runs', 'Rides'])
  })

  it('returns to the old order when the new one is not stored', async () => {
    const server = createSavedViewsServer()
    const { result, runs, rides } = await renderTwoViews(
      (operation, variables) =>
        operation === REORDER_SAVED_VIEWS
          ? Promise.reject(new Error('offline'))
          : server.handle(operation, variables),
      server,
    )

    await act(async () => {
      expect(await result.current.state.views.onReorder([rides.id, runs.id])).toBe(false)
    })

    expect(names(result.current.state.views.items)).toEqual(['Runs', 'Rides'])
    expect(result.current.state.views.changeError).toBe('reorder')
  })

  it('stores a deleted view under another name when its name is taken meanwhile', async () => {
    const { result, server, runs } = await renderTwoViews()
    await act(async () => {
      await result.current.state.views.onDelete()
    })
    server.views.push({ ...server.of('EVENTS')[0]!, id: 'SavedView:99', name: 'Rides' })
    act(() => result.current.state.views.onRetry())
    await waitFor(() => expect(result.current.state.views.items).toHaveLength(2))

    await undo(result)

    expect(server.of('EVENTS').map(({ name }) => name)).toEqual(['Runs', 'Rides (Kopie)', 'Rides'])
    expect(result.current.state.views.items.map(({ id }) => id)).toContain(runs.id)
  })

  it('keeps the undo when it fails', async () => {
    const server = createSavedViewsServer()
    let broken = false
    const { result } = await renderTwoViews((operation, variables) => {
      if (broken && operation === SAVE_SAVED_VIEW)
        return { data: null, errors: [{ message: 'x', extensions: { code: 'X' } }] }
      return server.handle(operation, variables)
    }, server)
    await act(async () => {
      await result.current.state.views.onDelete()
    })
    broken = true

    await undo(result)

    expect(result.current.state.views.changeError).toBe('save')
    expect(result.current.state.views.undo).toEqual({ kind: 'delete', name: 'Rides' })
  })

  it('renames a view and leaves its stored payload alone', async () => {
    const { result, server } = await renderTwoViews()
    const stored = server.of('EVENTS')[1]!.data
    await change(result)

    await act(async () => {
      expect(await result.current.state.views.onRename(' Evening rides ')).toBe(true)
    })

    expect(server.of('EVENTS')[1]).toMatchObject({ name: 'Evening rides', data: stored })
    expect(result.current.state.views.isModified).toBe(true)
  })

  it('forgets the undo when it is dismissed', async () => {
    const { result, runs } = await renderTwoViews()
    await change(result)
    act(() => result.current.state.views.onApply(runs.id))

    act(() => result.current.state.views.onDismissUndo())

    expect(result.current.state.views.undo).toBeNull()
  })
})

describe('quick filter', () => {
  type Snapshot = { quickFilter: string; q: string | null; where: unknown }

  function renderPage(url = '/') {
    const snapshots: Snapshot[] = []
    const controls: { state?: ReturnType<typeof useEventsPageState> } = {}

    function Probe() {
      const state = useEventsPageState()
      const q = new URLSearchParams(useLocation().search).get('q')
      controls.state = state
      snapshots.push({ quickFilter: state.filters.quickFilter, q, where: state.where })
      return null
    }

    const router = createMemoryRouter([{ path: '/', element: <Probe /> }], {
      initialEntries: [url],
    })
    const { environment } = createTestEnvironment(createSavedViewsServer().handle)
    render(
      <RelayEnvironmentProvider environment={environment}>
        <RouterProvider router={router} />
      </RelayEnvironmentProvider>,
    )

    const latest = () => snapshots[snapshots.length - 1]
    const type = (value: string) => act(() => controls.state?.filters.onQuickFilterChange(value))
    return { snapshots, latest, type, router }
  }

  async function waitForDebounce() {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })
  }

  async function flushRouter() {
    await act(async () => {
      await vi.runAllTimersAsync()
    })
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  describe('useGridPageState quick filter', () => {
    it('keeps the typed text visible while the URL takes the committed value', async () => {
      const page = renderPage()

      page.type('run')
      const typedAt = page.snapshots.length - 1
      await waitForDebounce()
      await flushRouter()

      expect(page.snapshots.slice(typedAt).map(({ quickFilter }) => quickFilter)).not.toContain('')
      expect(page.latest()).toMatchObject({ quickFilter: 'run', q: 'run' })
      expect(JSON.stringify(page.latest().where)).toContain('run')
    })

    it('keeps text typed while an earlier value is still being written to the URL', async () => {
      const page = renderPage()

      page.type('ru')
      await waitForDebounce()
      page.type('run')
      const typedAt = page.snapshots.length - 1
      await flushRouter()

      expect(page.snapshots.slice(typedAt).map(({ quickFilter }) => quickFilter)).not.toContain(
        'ru',
      )
      expect(page.latest()).toMatchObject({ quickFilter: 'run', q: 'run' })
    })

    it('does not write the URL when nothing was typed', async () => {
      const page = renderPage('/?q=run')
      const navigations = vi.fn()
      page.router.subscribe(navigations)

      await flushRouter()

      expect(navigations).not.toHaveBeenCalled()
      expect(page.latest()).toMatchObject({ quickFilter: 'run', q: 'run' })
    })

    it('shows a URL value changed elsewhere instead of an older draft', async () => {
      const page = renderPage('/?q=run')

      page.type('ride')
      await act(async () => {
        await page.router.navigate('/?q=walk', { replace: true })
      })
      await flushRouter()

      expect(page.latest()).toMatchObject({ quickFilter: 'walk', q: 'walk' })
    })
  })
})

describe('persistence', () => {
  const columns = [{ colId: 'name', width: 200 }]
  function visit(url: string, server = createSavedViewsServer()) {
    const { wrapper } = relayHookWrapper(server.handle, { path: url })
    return renderHook(() => ({ state: useEventsPageState(), search: useLocation().search }), {
      wrapper,
    })
  }

  const params = (search: string) => new URLSearchParams(search)

  afterEach(() => localStorage.clear())

  describe('remembered page state', () => {
    it('brings back every filter and the sort after the page was left', async () => {
      const query = new URLSearchParams({
        q: 'run',
        from: '2026-01-01',
        to: '2026-03-01',
        sort: 'name',
        'filter.name.filterType': 'text',
        'filter.name.type': 'contains',
        'filter.name.filter': 'x',
      })
      const first = visit(`/?${query}`)
      await waitFor(() => expect(first.result.current.state.views.status).toBe('ready'))
      first.unmount()

      const second = visit('/')

      await waitFor(() =>
        expect(params(second.result.current.search).toString()).toBe(query.toString()),
      )
      expect(second.result.current.state.filters.quickFilter).toBe('run')
      expect(second.result.current.state.filters.fromFilter).toBe('2026-01-01')
      expect(second.result.current.state.filters.toFilter).toBe('2026-03-01')
    })

    it('rewrites the JSON parameters of an older link as readable ones', async () => {
      const link = new URLSearchParams({
        gridSort: JSON.stringify([{ colId: 'name', sort: 'desc' }]),
        gridFilters: JSON.stringify({ name: { type: 'contains', filter: 'x' } }),
      })
      const page = visit(`/?${link}`)

      await waitFor(() =>
        expect(params(page.result.current.search).toString()).toBe(
          'filter.name.type=contains&filter.name.filter=x&sort=-name',
        ),
      )
    })

    it('keeps a quick filter that was typed just before the page was left', async () => {
      const first = visit('/')
      act(() => first.result.current.state.filters.onQuickFilterChange('swim'))
      first.unmount()

      const second = visit('/')

      await waitFor(() => expect(second.result.current.state.filters.quickFilter).toBe('swim'))
    })

    it('keeps a committed quick filter', async () => {
      const first = visit('/')
      act(() => first.result.current.state.filters.onQuickFilterChange('swim'))
      await waitFor(() => expect(params(first.result.current.search).get('q')).toBe('swim'))
      first.unmount()

      const second = visit('/')

      await waitFor(() => expect(second.result.current.state.filters.quickFilter).toBe('swim'))
    })

    it('forgets the filters once they are reset', async () => {
      const first = visit('/?q=run')
      act(() => first.result.current.state.filters.onResetFilters())
      await waitFor(() => expect(first.result.current.search).toBe(''))
      first.unmount()

      const second = visit('/')

      expect(second.result.current.search).toBe('')
    })

    it('remembers the chosen saved view', async () => {
      const server = createSavedViewsServer()
      const first = visit('/?q=run', server)
      await waitFor(() => expect(first.result.current.state.views.status).toBe('ready'))
      act(() => first.result.current.state.onColumnStateChange(columns))
      await act(async () => {
        await first.result.current.state.views.onCreate('Runs')
      })
      await waitFor(() => expect(first.result.current.state.views.selectedId).not.toBe(''))
      const id = first.result.current.state.views.selectedId
      first.unmount()

      const second = visit('/', server)

      await waitFor(() => expect(second.result.current.state.views.selectedId).toBe(id))
      act(() => second.result.current.state.onColumnStateChange(columns))
      await waitFor(() => expect(second.result.current.state.views.isModified).toBe(false))
    })

    it('forgets the chosen view when no view is chosen', async () => {
      const server = createSavedViewsServer()
      const first = visit('/?q=run', server)
      await waitFor(() => expect(first.result.current.state.views.status).toBe('ready'))
      act(() => first.result.current.state.onColumnStateChange(columns))
      await act(async () => {
        await first.result.current.state.views.onCreate('Runs')
      })
      await waitFor(() => expect(first.result.current.state.views.selectedId).not.toBe(''))
      act(() => first.result.current.state.views.onApply(''))
      first.unmount()

      const second = visit('/', server)

      await waitFor(() => expect(second.result.current.state.views.status).toBe('ready'))
      expect(second.result.current.state.views.selectedId).toBe('')
    })
  })
})
