import { act, renderHook, waitFor } from '@testing-library/react'
import { useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { useEventsPageState } from '../../features/events/useEventsPageState'
import { relayHookWrapper } from '../utils/relay'
import { createSavedViewsServer } from '../utils/savedViews'

const columns = [{ colId: 'name', width: 200 }]
const sort = JSON.stringify([{ colId: 'name', sort: 'asc' }])
const filterModel = JSON.stringify({ name: { filterType: 'text', type: 'contains', filter: 'x' } })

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
      gridSort: sort,
      gridFilters: filterModel,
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
