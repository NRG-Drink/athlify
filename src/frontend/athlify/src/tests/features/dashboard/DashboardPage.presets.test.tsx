import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import { DASHBOARD_EXTRA_STORAGE_KEY } from '../../../features/dashboard/dashboardPreferences'
import initialPresets from './initialPresets.fixture.json'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import { chooseView, clickInViewList, expectChosenView } from '../../utils/viewBar'
import { dashboardHandlers, headerSort, path, twoCharts } from '../../utils/dashboardPage'

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const { handler } = dashboardHandlers(() => savedViews)

const presetColumn = (colId: string, hide = false) => ({
  colId,
  width: 120,
  hide,
  pinned: colId === 'period' ? 'left' : null,
})

/** A preset that changes every part of the page. */
const workspaceView = {
  id: 'workspace',
  scope: 'DASHBOARD' as const,
  name: 'Arbeitsplatz',
  version: 2,
  data: {
    filters: {
      from: '2026-11-01',
      to: '2026-11-30',
      grouping: 'week',
      typeIds: [],
      tagIds: [],
      layout: 'rows',
    },
    sort: [{ colId: 'distance', sort: 'asc' }],
    columns: [presetColumn('period'), presetColumn('distance'), presetColumn('count', true)],
    extra: {
      charts: [
        { id: 'x', open: true, metrics: ['track.distance'], kinds: {}, showEvents: true },
        { id: 'y', open: true, metrics: ['fitness.tss'], kinds: {}, showEvents: true },
      ],
      tableWidth: 55,
    },
  },
}

const columnIds = (grid: HTMLElement) =>
  [...grid.querySelectorAll('.ag-header-cell[col-id]')]
    .sort(
      (a, b) => Number(a.getAttribute('aria-colindex')) - Number(b.getAttribute('aria-colindex')),
    )
    .map((header) => header.getAttribute('col-id'))

/** The splitters are hidden below the lg breakpoint, which jsdom applies, so they have no accessible name. */
const splittersOf = () =>
  screen
    .queryAllByRole('separator', { hidden: true })
    .filter((splitter) => splitter.getAttribute('aria-label') === 'Breite der Tabelle')

describe('DashboardPage presets', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    window.localStorage.clear()
    mockGridViewport()
  })

  const choose = async (user: UserEvent, name: string) => {
    await chooseView(user, name)
    await expectChosenView(name)
  }

  it('restores sort, columns, charts and table width, and resets them with no preset', async () => {
    savedViews = createSavedViewsServer([workspaceView])
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), { path })
    const grid = await screen.findByRole('grid')

    await choose(user, 'Arbeitsplatz')

    await waitFor(() => expect(router.state.location.search).toContain('sort=distance'))
    await waitFor(() => expect(splittersOf()[0]).toHaveAttribute('aria-valuenow', '55'))
    expect(screen.getByRole('heading', { level: 2, name: 'Diagramm 2' })).toBeInTheDocument()
    const restored = screen.getByRole('grid')
    await waitFor(() => expect(columnIds(restored).slice(0, 2)).toEqual(['period', 'distance']))
    expect(columnIds(restored)).not.toContain('count')
    await waitFor(() => expect(headerSort(restored, 'distance')).toBe('ascending'))
    await expectChosenView('Arbeitsplatz')
    expect(screen.queryByText('geändert')).not.toBeInTheDocument()

    await clickInViewList(user, 'Keine Ansicht')

    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(screen.queryByRole('heading', { level: 2, name: 'Diagramm 2' })).not.toBeInTheDocument()
    await waitFor(() => expect(columnIds(screen.getByRole('grid'))).toContain('count'))
    expect(headerSort(screen.getByRole('grid'), 'period')).toBe('descending')
    expect(grid).toBeDefined()
  })

  /** Every accessible name a view button had, also for a single commit. */
  const recordViewNames = () => {
    const names: string[] = []
    const observer = new MutationObserver((records) => {
      for (const { target, oldValue } of records) {
        names.push(oldValue ?? '', (target as Element).getAttribute('aria-label') ?? '')
      }
    })
    observer.observe(screen.getByRole('group', { name: 'Ansichten' }), {
      subtree: true,
      attributeFilter: ['aria-label'],
      attributeOldValue: true,
    })
    return () => {
      observer.disconnect()
      return names
    }
  }

  it('never marks a view as changed while it switches to another one', async () => {
    savedViews = createSavedViewsServer(
      initialPresets.map(({ germanName, data }) => ({
        id: germanName,
        scope: 'DASHBOARD',
        name: germanName,
        version: 2,
        data,
      })),
    )
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    const [first, second] = initialPresets
    await choose(user, first!.germanName)
    const stopRecording = recordViewNames()

    await choose(user, second!.germanName)
    await choose(user, first!.germanName)

    expect(stopRecording().filter((name) => name.endsWith(', geändert'))).toEqual([])
  })

  it('does not show a freshly chosen initial preset as changed', async () => {
    const { germanName, data } = initialPresets[0]!
    savedViews = createSavedViewsServer([
      { id: 'initial', scope: 'DASHBOARD', name: germanName, version: 2, data },
    ])
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await choose(user, germanName)

    await waitFor(() =>
      expect(router.state.location.search).toContain(`period=${data.filters.period}`),
    )
    await screen.findByRole('grid')
    await expectChosenView(germanName)
    expect(screen.queryByText('geändert')).not.toBeInTheDocument()
  })

  it('applies the filters of a version 1 preset and keeps sort, columns and charts', async () => {
    window.localStorage.setItem(DASHBOARD_EXTRA_STORAGE_KEY, twoCharts)
    savedViews = createSavedViewsServer([
      {
        id: 'old',
        scope: 'DASHBOARD',
        name: 'Alt',
        version: 1,
        data: { search: 'period=all&group=year' },
      },
    ])
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), {
      path: `${path}&sort=-distance`,
    })
    await screen.findByRole('grid')

    await choose(user, 'Alt')

    await waitFor(() => expect(router.state.location.search).toContain('period=all'))
    expect(router.state.location.search).toContain('sort=-distance')
    expect(screen.getByRole('heading', { level: 2, name: 'Diagramm 2' })).toBeInTheDocument()
    await expectChosenView('Alt')
  })
})
