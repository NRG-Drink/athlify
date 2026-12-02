import { act, render } from '@testing-library/react'
import { RelayEnvironmentProvider } from 'react-relay'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useEventsPageState } from '../../features/events/useEventsPageState'
import { createTestEnvironment } from '../utils/relay'
import { createSavedViewsServer } from '../utils/savedViews'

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

    expect(page.snapshots.slice(typedAt).map(({ quickFilter }) => quickFilter)).not.toContain('ru')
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
