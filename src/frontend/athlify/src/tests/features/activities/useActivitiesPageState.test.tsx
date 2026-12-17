import { act, renderHook, waitFor, render } from '@testing-library/react'
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest'
import { localDateKey } from '../../../lib/period'
import { activitiesSavedViewCodec } from '../../../features/activities/ActivitiesGridState'
import {
  useActivitiesPageState,
  type ActivitiesPageState,
} from '../../../features/activities/useActivitiesPageState'
import { defaultActivitySort } from '../../../features/activities/activityQuery'
import { relayHookWrapper, createTestEnvironment } from '../../utils/relay'
import { createSavedViewsServer, type ServerSavedView } from '../../utils/savedViews'
import { useCallback } from 'react'
import { RelayEnvironmentProvider } from 'react-relay'
import { createMemoryRouter, RouterProvider, useSearchParams } from 'react-router-dom'

/** Nothing loaded yet, so no filter value is dropped. */
const known = {}

function renderState(
  searchParams: URLSearchParams,
  replaceParams = vi.fn(),
  views: ServerSavedView[] = [],
) {
  const { wrapper } = relayHookWrapper(createSavedViewsServer(views).handle)
  return renderHook(() => useActivitiesPageState(searchParams, replaceParams, known), { wrapper })
}

describe('Activities page state', () => {
  it('sets the inclusive year-to-date range through today', () => {
    const replaceParams = vi.fn()
    const { result } = renderState(new URLSearchParams('sort=-distance'), replaceParams)
    const today = new Date()

    act(() => result.current.filters.onFilterYearToDate())

    const next = replaceParams.mock.calls[0]?.[0] as URLSearchParams
    expect(next.get('from')).toBe(`${today.getFullYear()}-01-01`)
    expect(next.get('to')).toBe(localDateKey(today))
    expect(next.get('sort')).toBe('-distance')
  })

  it('counts the ticked category filters as filtered columns', () => {
    const { result } = renderState(new URLSearchParams('type=type-road&wind=2'))

    expect(result.current.filters.columnFilterCount).toBe(2)
  })

  it('resets filters without changing the sort or unrelated URL parameters', () => {
    const replaceParams = vi.fn()
    const { result } = renderState(
      new URLSearchParams('q=ride&from=2026-01-01&sort=-distance&tab=history'),
      replaceParams,
    )

    act(() => result.current.filters.onResetFilters())

    const next = replaceParams.mock.calls[0]?.[0] as URLSearchParams
    expect(next.get('q')).toBeNull()
    expect(next.get('from')).toBeNull()
    expect(next.get('sort')).toBe('-distance')
    expect(next.get('tab')).toBe('history')
  })

  it('resets filters and sorting, while preserving unrelated URL parameters', () => {
    const replaceParams = vi.fn()
    const { result } = renderState(
      new URLSearchParams('q=ride&sort=-distance&tab=history'),
      replaceParams,
    )

    act(() => result.current.views.onApply(''))

    const next = replaceParams.mock.calls[0]?.[0] as URLSearchParams
    expect(next.get('q')).toBeNull()
    expect(next.get('sort')).toBeNull()
    expect(next.get('tab')).toBe('history')
  })

  it('selects only the picked view and marks it modified when its column layout no longer matches', async () => {
    const query = {
      filters: {},
      gridFilters: {},
      quickFilter: '',
      fromFilter: '',
      toFilter: '',
      sort: defaultActivitySort,
    }
    const dateColumns = [{ colId: 'date', width: 180 }]
    const distanceColumns = [{ colId: 'distance', width: 120 }]
    const stored = (id: string, name: string, columns: typeof dateColumns): ServerSavedView => ({
      id,
      scope: 'ACTIVITIES',
      name,
      version: activitiesSavedViewCodec.version,
      data: activitiesSavedViewCodec.serialize({ query, columns }),
    })

    const { result } = renderState(new URLSearchParams(), vi.fn(), [
      stored('date-view', 'Date view', dateColumns),
      stored('distance-view', 'Distance view', distanceColumns),
    ])
    await waitFor(() => expect(result.current.views.items).toHaveLength(2))
    act(() => result.current.onColumnStateChange(distanceColumns))

    expect(result.current.views.selectedId).toBe('')

    act(() => result.current.views.onApply('distance-view'))
    expect(result.current.views.selectedId).toBe('distance-view')

    expect(result.current.views.isModified).toBe(false)

    act(() => result.current.onColumnStateChange(dateColumns))
    expect(result.current.views.selectedId).toBe('distance-view')
    expect(result.current.views.isModified).toBe(true)

    act(() => result.current.views.onApply(''))
    expect(result.current.views.selectedId).toBe('')
  })

  it('chooses no view and resets filters, sort and table', async () => {
    const replaceParams = vi.fn()
    const query = {
      filters: {},
      gridFilters: {},
      quickFilter: 'ride',
      fromFilter: '',
      toFilter: '',
      sort: defaultActivitySort,
    }
    const columns = [{ colId: 'date', width: 180 }]
    const { result } = renderState(new URLSearchParams('q=ride&sort=-distance'), replaceParams, [
      {
        id: 'v1',
        scope: 'ACTIVITIES',
        name: 'Rides',
        version: activitiesSavedViewCodec.version,
        data: activitiesSavedViewCodec.serialize({ query, columns }),
      },
    ])
    await waitFor(() => expect(result.current.views.items).toHaveLength(1))
    act(() => result.current.views.onApply('v1'))
    expect(result.current.views.selectedId).toBe('v1')

    act(() => result.current.views.onApply(''))

    expect(result.current.views.selectedId).toBe('')
    const next = replaceParams.mock.calls.at(-1)?.[0] as URLSearchParams
    expect(next.get('q')).toBeNull()
    expect(next.get('sort')).toBeNull()
    expect(result.current.resetTableVersion).toBe(1)
  })
})

describe('quick filter', () => {
  type Snapshot = { quickFilter: string; q: string | null }

  function renderPage(url = '/') {
    const snapshots: Snapshot[] = []
    const controls: { state?: ActivitiesPageState } = {}

    function Probe() {
      const [searchParams, setSearchParams] = useSearchParams()
      const replaceParams = useCallback(
        (next: URLSearchParams) => setSearchParams(next, { replace: true }),
        [setSearchParams],
      )
      const state = useActivitiesPageState(searchParams, replaceParams, known)
      controls.state = state
      snapshots.push({ quickFilter: state.filters.quickFilter, q: searchParams.get('q') })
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
    return { snapshots, latest, type, router, controls }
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

  describe('Activities quick filter', () => {
    it('keeps the typed text visible while the URL takes the committed value', async () => {
      const page = renderPage('/?sort=-distance')

      page.type('ride')
      const typedAt = page.snapshots.length - 1
      await waitForDebounce()
      await flushRouter()

      expect(page.snapshots.slice(typedAt).map(({ quickFilter }) => quickFilter)).not.toContain('')
      expect(page.latest()).toMatchObject({ quickFilter: 'ride', q: 'ride' })
      expect(page.controls.state?.query.quickFilter).toBe('ride')
      expect(page.router.state.location.search).toContain('sort=-distance')
    })

    it('keeps text typed while an earlier value is still being written to the URL', async () => {
      const page = renderPage()

      page.type('rid')
      await waitForDebounce()
      page.type('ride')
      const typedAt = page.snapshots.length - 1
      await flushRouter()

      expect(page.snapshots.slice(typedAt).map(({ quickFilter }) => quickFilter)).not.toContain(
        'rid',
      )
      expect(page.latest()).toMatchObject({ quickFilter: 'ride', q: 'ride' })
    })

    it('clears the input without showing the old text when the filters are reset', async () => {
      const page = renderPage('/?q=ride')

      act(() => page.controls.state?.filters.onResetFilters())
      const resetAt = page.snapshots.length - 1
      await flushRouter()

      expect(page.snapshots.slice(resetAt).map(({ quickFilter }) => quickFilter)).not.toContain(
        'ride',
      )
      expect(page.latest()).toMatchObject({ quickFilter: '', q: null })
    })

    it('shows a URL value changed elsewhere instead of an older draft', async () => {
      const page = renderPage('/?q=ride')

      page.type('run')
      await act(async () => {
        await page.router.navigate('/?q=walk', { replace: true })
      })
      await flushRouter()

      expect(page.latest()).toMatchObject({ quickFilter: 'walk', q: 'walk' })
    })
  })
})
