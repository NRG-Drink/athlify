import { act, render } from '@testing-library/react'
import { useCallback } from 'react'
import { RelayEnvironmentProvider } from 'react-relay'
import { createMemoryRouter, RouterProvider, useSearchParams } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  useActivitiesPageState,
  type ActivitiesPageState,
} from '../../../features/activities/useActivitiesPageState'
import { createTestEnvironment } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'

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
    const state = useActivitiesPageState(searchParams, replaceParams)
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

    expect(page.snapshots.slice(typedAt).map(({ quickFilter }) => quickFilter)).not.toContain('rid')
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
