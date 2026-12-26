import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import {
  DASHBOARD_EXTRA_STORAGE_KEY,
  DASHBOARD_PREFERENCES_STORAGE_KEY,
} from '../../../features/dashboard/dashboardPreferences'
import { DASHBOARD_COLUMN_STORAGE_KEY } from '../../../features/dashboard/dashboardTableColumns'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import { clickInChip, openChip, toggleColumn } from '../../utils/viewBar'
import {
  ACTIVITIES,
  BODY_STATS,
  EVENTS,
  cell,
  dashboardHandlers,
  isWarmUp,
  noMore,
  path,
  twoCharts,
} from '../../utils/dashboardPage'

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const { handler } = dashboardHandlers(() => savedViews)

const storedCharts = () =>
  JSON.parse(window.localStorage.getItem(DASHBOARD_EXTRA_STORAGE_KEY) ?? '{}').charts

describe('DashboardPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    window.localStorage.clear()
    mockGridViewport()
  })

  it('aggregates activities and body stats per week and lists the events of the period', async () => {
    renderWithRelay(<DashboardPage />, handler(), { path })

    const grid = await screen.findByRole('grid')
    await waitFor(() => expect(cell(grid, '2026-11-02', 'count')).not.toBeNull())
    expect(cell(grid, '2026-11-02', 'period')).toHaveTextContent('KW 45')
    expect(cell(grid, '2026-11-02', 'count')).toHaveTextContent('2')
    expect(cell(grid, '2026-11-02', 'distance')).toHaveTextContent('60.0')
    expect(cell(grid, '2026-11-02', 'tss')).toHaveTextContent('120')
    expect(cell(grid, '2026-11-02', 'weight')).toHaveTextContent('72.0')
    expect(cell(grid, '2026-11-02', 'events')).toHaveTextContent('Sturz am Pass')
    expect(screen.queryByText(/im Diagramm markiert/)).not.toBeInTheDocument()
  })

  it('counts the range and the tag filter on the filter button', async () => {
    renderWithRelay(<DashboardPage />, handler(), { path: '/?period=ytd&tag=t1' })

    expect(await screen.findByRole('button', { name: 'Filter 2' })).toBeInTheDocument()
  })

  it('resets the range, types and tags, but no display setting', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), {
      path: '/?period=ytd&group=month&layout=rows&compare=lastYear&tag=t1&type=a1',
    })

    const popover = await openChip(user, 'Filter')
    await user.click(within(popover).getByRole('button', { name: 'Filter zurücksetzen' }))

    await waitFor(() => expect(router.state.location.search).not.toContain('tag='))
    const params = new URLSearchParams(router.state.location.search)
    expect(Object.fromEntries(params)).toEqual({
      compare: 'lastYear',
      group: 'month',
      layout: 'rows',
    })
  })

  it('remembers a collapsed table', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await user.click(screen.getByRole('button', { name: 'Aggregierte Daten' }))

    await waitFor(() =>
      expect(
        JSON.parse(window.localStorage.getItem(DASHBOARD_PREFERENCES_STORAGE_KEY) ?? '{}'),
      ).toMatchObject({ cardsOpen: { table: false } }),
    )
  })

  it('shows only the table in full screen, also a hidden one, and leaves with Escape', async () => {
    localStorage.setItem(
      DASHBOARD_PREFERENCES_STORAGE_KEY,
      JSON.stringify({ cardsOpen: { table: false } }),
    )
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), {
      path: `/dashboard${path.slice(1)}&fullscreen=1`,
      routePath: '/dashboard',
    })

    expect(await screen.findByRole('grid')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Kennzahlen/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Vollbild' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() => expect(router.state.location.search).not.toContain('fullscreen'))
    expect(router.state.location.search).toContain('from=2026-11-01')
    expect(screen.getByRole('button', { name: 'Vollbild' })).toHaveFocus()
  })

  it('explains the period column in a tooltip on its header', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await user.hover(await screen.findByText('Zeitraum', { selector: 'span[tabindex="0"]' }))

    expect(
      await screen.findByText(/Er richtet sich nach der gewählten Gruppierung/),
    ).toBeInTheDocument()
  })

  it('offers only a start and an end date for the time range', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    const popover = await openChip(user, 'Filter')

    expect(within(popover).getByRole('textbox', { name: 'Von' })).toBeInTheDocument()
    expect(within(popover).getByRole('textbox', { name: 'Bis' })).toBeInTheDocument()
    expect(
      within(popover).queryByRole('button', { name: /42 Tage|YTD|Halbjahr|Jahr|Alle Daten/ }),
    ).not.toBeInTheDocument()
  })

  it('shows all data once the start date is cleared', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), { path })
    const popover = await openChip(user, 'Filter')

    await user.clear(within(popover).getByRole('textbox', { name: 'Von' }))

    await waitFor(() => expect(router.state.location.search).toContain('from=1900-01-01'))
    expect(within(popover).getByRole('textbox', { name: 'Von' })).toHaveValue('')
  })

  it('shows the dates of the half year a link names in the date fields', async () => {
    const year = new Date().getFullYear()
    const { user } = renderWithRelay(<DashboardPage />, handler(), {
      path: '/?period=firstHalf',
    })
    await openChip(user, 'Filter')

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Von' })).toHaveValue(`01.01.${year}`),
    )
    expect(screen.getByRole('textbox', { name: 'Bis' })).toHaveValue(`30.06.${year}`)
  })

  it('shows the metric controls in the title row of the chart card', async () => {
    renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    const titleRowOf = (title: string) =>
      screen.getByRole('heading', { level: 2, name: title }).parentElement as HTMLElement

    const metrics = within(titleRowOf('Diagramm')).getByRole('group', {
      name: 'Im Diagramm angezeigte Metriken',
    })
    expect(
      within(metrics)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Track (1)', 'Fitness (0)', 'Körper (0)'])
  })

  it('offers optional columns and remembers the choice', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    const grid = await screen.findByRole('grid')
    await waitFor(() => expect(cell(grid, '2026-11-02', 'count')).not.toBeNull())
    expect(cell(grid, '2026-11-02', 'bodyFat')).toBeNull()

    await toggleColumn(user, 'Körperfett [%]')

    // jsdom has no layout, so AG Grid does not draw a newly shown column; the stored state proves it.
    await waitFor(() =>
      expect(window.localStorage.getItem(DASHBOARD_COLUMN_STORAGE_KEY)).not.toBeNull(),
    )
    const stored = JSON.parse(window.localStorage.getItem(DASHBOARD_COLUMN_STORAGE_KEY) ?? '[]')
    expect(stored.find((column: { colId: string }) => column.colId === 'bodyFat')).toMatchObject({
      hide: false,
    })
  })

  it('asks the server for the range and the selected type', async () => {
    const { calls, user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await clickInChip(user, 'Filter', 'Indoor')

    await waitFor(() => {
      const where = JSON.stringify(calls(ACTIVITIES).at(-1))
      expect(where).toContain('"type":{"id":{"in":["type-indoor"]}}')
    })
    expect(JSON.stringify(calls(EVENTS)[0])).toContain('"startDate":{"lte":"2026-11-30"}')
  })

  it('drops the filter on a deleted tag and keeps the others', async () => {
    const { calls } = renderWithRelay(<DashboardPage />, handler(), {
      path: `${path}${path.includes('?') ? '&' : '?'}tag=t1&tag=deleted`,
    })

    await waitFor(() => {
      const where = JSON.stringify(calls(ACTIVITIES).at(-1))
      expect(where).toContain('"tags":{"some":{"id":{"in":["t1"]}}}')
    })
  })

  it('reloads only the activities when the type filter changes', async () => {
    const { calls, user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    expect(calls(BODY_STATS)).toHaveLength(1)
    expect(calls(EVENTS)).toHaveLength(1)
    expect(calls(ACTIVITIES).filter(isWarmUp)).toHaveLength(1)

    await clickInChip(user, 'Filter', 'Indoor')

    await waitFor(() => expect(calls(ACTIVITIES)).toHaveLength(4))
    expect(calls(BODY_STATS)).toHaveLength(1)
    expect(calls(EVENTS)).toHaveLength(1)
  })

  it('shows empty messages when nothing matches', async () => {
    renderWithRelay(
      <DashboardPage />,
      handler({
        [ACTIVITIES]: { data: { activities: { nodes: [], pageInfo: noMore } } },
        [BODY_STATS]: { data: { bodyStats: { nodes: [], pageInfo: noMore } } },
        [EVENTS]: { data: { events: { nodes: [], pageInfo: noMore } } },
      }),
      { path },
    )

    expect(
      await screen.findByText('Keine Daten für die gewählten Metriken in diesem Zeitraum.'),
    ).toBeInTheDocument()
  })

  it('shows an error with a retry when loading fails', async () => {
    const { user } = renderWithRelay(
      <DashboardPage />,
      handler({ [ACTIVITIES]: { data: null, errors: [{ message: 'boom' }] } }),
      { path },
    )

    expect(await screen.findByText('Das Dashboard konnte nicht geladen werden.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
  })

  it('says that the events could not be loaded and shows the table without them', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let repaired = false
    const failed = handler({ [EVENTS]: { data: null, errors: [{ message: 'boom' }] } })
    const loaded = handler()
    const { user } = renderWithRelay(
      <DashboardPage />,
      (operation, variables) => (repaired ? loaded : failed)(operation, variables),
      { path },
    )

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Die Events konnten nicht geladen werden.')
    const grid = await screen.findByRole('grid')
    expect(within(grid).queryByText('Sturz am Pass')).not.toBeInTheDocument()

    repaired = true
    await user.click(within(alert).getByRole('button', { name: 'Erneut versuchen' }))

    expect(await screen.findByText('Sturz am Pass')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps the place of the table with a skeleton while the data loads', async () => {
    renderWithRelay(<DashboardPage />, handler({ [EVENTS]: new Promise(() => {}) }), { path })

    const table = await screen.findByRole('button', { name: 'Aggregierte Daten' })
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
    expect(table).toHaveAttribute('aria-expanded', 'true')
  })

  it('marks the data of the previous range as busy until the new range has loaded', async () => {
    let release: (() => void) | undefined
    const loaded = handler()
    const { router } = renderWithRelay(
      <DashboardPage />,
      (operation, variables) => {
        const response = loaded(operation, variables)
        if (operation !== EVENTS || !JSON.stringify(variables).includes('2026-10-01')) {
          return response
        }
        return new Promise((resolve) => (release = () => resolve(response)))
      },
      { path },
    )
    const grid = await screen.findByRole('grid')
    expect(grid.closest('[aria-busy]')).toBeNull()

    await router.navigate('/?from=2026-10-01&to=2026-11-30&group=week')

    await waitFor(() =>
      expect(screen.getByRole('grid').closest('[aria-busy="true"]')).not.toBeNull(),
    )
    release?.()
    await waitFor(() => expect(screen.getByRole('grid').closest('[aria-busy]')).toBeNull())
  })

  it('hides the chart panel and remembers it in the browser', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    expect(screen.getByRole('group', { name: 'Im Diagramm angezeigte Metriken' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Diagramm' }))

    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Im Diagramm angezeigte Metriken' }),
      ).not.toBeInTheDocument(),
    )
    expect(storedCharts()).toMatchObject([{ open: false }])
  })

  it('hides the data table and remembers it in the browser', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await user.click(screen.getByRole('button', { name: 'Aggregierte Daten' }))

    await waitFor(() => expect(screen.queryByRole('grid')).not.toBeInTheDocument())
    expect(
      JSON.parse(window.localStorage.getItem(DASHBOARD_PREFERENCES_STORAGE_KEY) ?? '{}'),
    ).toMatchObject({ cardsOpen: { table: false } })
  })

  const storedMetrics = () => storedCharts()[0].metrics

  it('combines metrics of several groups in the chart and remembers them', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await user.click(screen.getByRole('button', { name: 'Track (1)' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Höhenmeter' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Körper (0)' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Gewicht' }))

    expect(storedMetrics()).toEqual(['track.distance', 'track.elevationGain', 'body.weight'])
    const legend = await screen.findByRole('list', { name: 'Legende' })
    expect(legend).toHaveTextContent('Distanz (km)')
    expect(legend).toHaveTextContent('Höhenmeter (m)')
    expect(legend).toHaveTextContent('Gewicht (kg)')
  })

  it('lets the user pick the chart type of a ticked metric', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    await waitFor(() => expect(document.querySelector('.recharts-bar')).not.toBeNull())

    await user.click(screen.getByRole('button', { name: 'Track (1)' }))
    const kinds = await screen.findByRole('group', { name: 'Diagrammtyp von Distanz' })
    expect(within(kinds).getByRole('button', { name: 'Balken' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByRole('group', { name: 'Diagrammtyp von Zeit' })).not.toBeInTheDocument()
    await user.click(within(kinds).getByRole('button', { name: 'Fläche' }))

    expect(storedCharts()[0].kinds).toEqual({ 'track.distance': 'area' })
    await waitFor(() => expect(document.querySelector('.recharts-area')).not.toBeNull())
    expect(document.querySelector('.recharts-bar')).toBeNull()
  })

  it('adds another chart with a metric of a topic that is not shown yet, and removes it again', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    expect(screen.queryByRole('button', { name: /entfernen/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Diagramm hinzufügen' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Diagramm 2' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Diagramm 1' })).toBeVisible()
    expect(storedCharts().map((chart: { metrics: string[] }) => chart.metrics)).toEqual([
      ['track.distance'],
      ['fitness.tss'],
    ])
    const second = screen.getByRole('group', { name: 'Im Diagramm 2 angezeigte Metriken' })
    expect(within(second).getByRole('button', { name: 'Fitness (1)' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Diagramm 2 entfernen' }))

    await waitFor(() => expect(storedCharts()).toHaveLength(1))
    expect(screen.getByRole('heading', { level: 2, name: 'Diagramm' })).toBeVisible()
  })

  it('offers adding only on the last chart and removing on every chart', async () => {
    window.localStorage.setItem(DASHBOARD_EXTRA_STORAGE_KEY, twoCharts)
    renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    expect(screen.getAllByRole('button', { name: 'Diagramm hinzufügen' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: /entfernen/ })).toHaveLength(2)
  })

  it('selects the metrics of each chart independently', async () => {
    window.localStorage.setItem(DASHBOARD_EXTRA_STORAGE_KEY, twoCharts)
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    const second = screen.getByRole('group', { name: 'Im Diagramm 2 angezeigte Metriken' })

    await user.click(within(second).getByRole('button', { name: 'Fitness (1)' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Form (TSB)' }))

    expect(storedCharts().map((chart: { metrics: string[] }) => chart.metrics)).toEqual([
      ['track.distance'],
      ['fitness.ctl', 'fitness.tsb'],
    ])
  })

  it('marks the events in the chart and lets the user switch that off per chart', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    await waitFor(() => expect(document.querySelector('.recharts-reference-line')).not.toBeNull())
    expect(screen.getByRole('img', { name: /1 Events markiert/ })).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Events' }))

    await waitFor(() => expect(document.querySelector('.recharts-reference-line')).toBeNull())
    expect(screen.getByRole('img', { name: /0 Events markiert/ })).toBeInTheDocument()
    expect(storedCharts()[0].showEvents).toBe(false)
  })

  it('keeps at least one metric in the chart', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await user.click(screen.getByRole('button', { name: 'Track (1)' }))

    expect(await screen.findByRole('checkbox', { name: 'Distanz' })).toBeDisabled()
  })

  it('hides a metric through its legend entry', async () => {
    window.localStorage.setItem(
      DASHBOARD_EXTRA_STORAGE_KEY,
      JSON.stringify({ charts: [{ id: 'a', metrics: ['track.distance', 'track.hours'] }] }),
    )
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    const legend = await screen.findByRole('list', { name: 'Legende' })

    await user.click(within(legend).getByRole('button', { name: /Zeit/ }))

    expect(storedMetrics()).toEqual(['track.distance'])
    await waitFor(() => expect(within(legend).queryByRole('button')).not.toBeInTheDocument())
  })
})
