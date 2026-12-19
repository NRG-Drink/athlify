import { act, render, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import { RelayEnvironmentProvider } from 'react-relay'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { localDateKey } from '../../../lib/period'
import { activitiesSavedViewCodec } from '../../../features/activities/ActivitiesGridState'
import {
  useActivitiesPageState,
  type ActivitiesPageState,
} from '../../../features/activities/useActivitiesPageState'
import { defaultActivitySort } from '../../../features/activities/activityQuery'
import { createTestEnvironment } from '../../utils/relay'
import { createSavedViewsServer, type ServerSavedView } from '../../utils/savedViews'

/** Nothing loaded yet, so no filter value is dropped. */
const known = {}

const noFilters = { quick: '', from: '', to: '', grid: {} }

function renderState(url = '/', views: ServerSavedView[] = []) {
  const controls: { state?: ActivitiesPageState; quickFilters: string[] } = { quickFilters: [] }

  function Probe() {
    controls.state = useActivitiesPageState(known)
    controls.quickFilters.push(controls.state.filters.quickFilter)
    return null
  }

  const router = createMemoryRouter([{ path: '/', element: <Probe /> }], { initialEntries: [url] })
  const { environment } = createTestEnvironment(createSavedViewsServer(views).handle)
  render(
    <RelayEnvironmentProvider environment={environment}>
      <RouterProvider router={router} />
    </RelayEnvironmentProvider>,
  )

  return {
    router,
    quickFilters: controls.quickFilters,
    result: {
      get current() {
        return controls.state as ActivitiesPageState
      },
    },
    params: () => new URLSearchParams(router.state.location.search),
  }
}

beforeEach(() => {
  localStorage.clear()
})

describe('Activities page state', () => {
  it('sets the inclusive year-to-date range through today', async () => {
    const { result, params } = renderState('/?sort=-distance')
    const today = new Date()

    act(() => result.current.filters.onFilterYearToDate())

    await waitFor(() => expect(params().get('from')).toBe(`${today.getFullYear()}-01-01`))
    expect(params().get('to')).toBe(localDateKey(today))
    expect(params().get('sort')).toBe('-distance')
  })

  it('counts the ticked category filters as filtered columns', () => {
    const { result } = renderState('/?type=type-road&wind=2')

    expect(result.current.filters.columnFilterIds).toHaveLength(2)
  })

  it('resets filters without changing the sort or unrelated URL parameters', async () => {
    const { result, params } = renderState('/?q=ride&from=2026-01-01&sort=-distance&tab=history')

    act(() => result.current.filters.onResetFilters())

    await waitFor(() => expect(params().get('q')).toBeNull())
    expect(params().get('from')).toBeNull()
    expect(params().get('sort')).toBe('-distance')
    expect(params().get('tab')).toBe('history')
  })

  it('resets filters and sorting, while preserving unrelated URL parameters', async () => {
    const { result, params } = renderState('/?q=ride&sort=-distance&tab=history')

    act(() => result.current.views.onApply(''))

    await waitFor(() => expect(params().get('q')).toBeNull())
    expect(params().get('sort')).toBeNull()
    expect(params().get('tab')).toBe('history')
  })

  it('does not remember the open merge dialog as a filter', () => {
    renderState('/?q=ride&merge=activity-1')

    expect(Object.values(localStorage).join()).toContain('q=ride')
    expect(Object.values(localStorage).join()).not.toContain('merge')
  })

  it('selects only the picked view and marks it modified when its column layout no longer matches', async () => {
    const dateColumns = [{ colId: 'date', width: 180 }]
    const distanceColumns = [{ colId: 'distance', width: 120 }]
    const stored = (id: string, name: string, columns: typeof dateColumns): ServerSavedView => ({
      id,
      scope: 'ACTIVITIES',
      name,
      version: activitiesSavedViewCodec.version,
      data: activitiesSavedViewCodec.serialize({
        filters: noFilters,
        sort: defaultActivitySort,
        columns,
      }),
    })

    const { result } = renderState('/', [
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

  it('applies a view of version 1, which stored the URL parameters', async () => {
    const { result, params } = renderState('/', [
      {
        id: 'v1',
        scope: 'ACTIVITIES',
        name: 'Rides',
        version: 1,
        data: { query: 'q=ride&type=type-road&sort=-distance' },
      },
    ])
    await waitFor(() => expect(result.current.views.items).toHaveLength(1))

    act(() => result.current.views.onApply('v1'))

    await waitFor(() => expect(params().get('q')).toBe('ride'))
    expect(params().getAll('type')).toEqual(['type-road'])
    expect(params().get('sort')).toBe('-distance')
  })

  it('chooses no view and resets filters, sort and table', async () => {
    const { result, params } = renderState('/?q=ride&sort=-distance', [
      {
        id: 'v1',
        scope: 'ACTIVITIES',
        name: 'Rides',
        version: activitiesSavedViewCodec.version,
        data: activitiesSavedViewCodec.serialize({
          filters: { ...noFilters, quick: 'ride' },
          sort: defaultActivitySort,
          columns: [{ colId: 'date', width: 180 }],
        }),
      },
    ])
    await waitFor(() => expect(result.current.views.items).toHaveLength(1))
    act(() => result.current.views.onApply('v1'))
    expect(result.current.views.selectedId).toBe('v1')

    act(() => result.current.views.onApply(''))

    expect(result.current.views.selectedId).toBe('')
    await waitFor(() => expect(params().toString()).toBe(''))
    expect(result.current.resetTableVersion).toBe(1)
  })
})

describe('quick filter', () => {
  const type = (page: ReturnType<typeof renderState>, value: string) =>
    act(() => page.result.current.filters.onQuickFilterChange(value))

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
      const page = renderState('/?sort=-distance')

      type(page, 'ride')
      const typedAt = page.quickFilters.length - 1
      await waitForDebounce()
      await flushRouter()

      expect(page.quickFilters.slice(typedAt)).not.toContain('')
      expect(page.result.current.filters.quickFilter).toBe('ride')
      expect(page.params().get('q')).toBe('ride')
      expect(page.result.current.query.quickFilter).toBe('ride')
      expect(page.router.state.location.search).toContain('sort=-distance')
    })

    it('keeps text typed while an earlier value is still being written to the URL', async () => {
      const page = renderState()

      type(page, 'rid')
      await waitForDebounce()
      type(page, 'ride')
      const typedAt = page.quickFilters.length - 1
      await flushRouter()

      expect(page.quickFilters.slice(typedAt)).not.toContain('rid')
      expect(page.result.current.filters.quickFilter).toBe('ride')
      expect(page.params().get('q')).toBe('ride')
    })

    it('clears the input without showing the old text when the filters are reset', async () => {
      const page = renderState('/?q=ride')

      act(() => page.result.current.filters.onResetFilters())
      const resetAt = page.quickFilters.length - 1
      await flushRouter()

      expect(page.quickFilters.slice(resetAt)).not.toContain('ride')
      expect(page.result.current.filters.quickFilter).toBe('')
      expect(page.params().get('q')).toBe(null)
    })

    it('shows a URL value changed elsewhere instead of an older draft', async () => {
      const page = renderState('/?q=ride')

      type(page, 'run')
      await act(async () => {
        await page.router.navigate('/?q=walk', { replace: true })
      })
      await flushRouter()

      expect(page.result.current.filters.quickFilter).toBe('walk')
      expect(page.params().get('q')).toBe('walk')
    })
  })
})
