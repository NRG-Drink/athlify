import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACTIVE_BUCKET_CLASS } from '../../../components/TrendChart'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import {
  DASHBOARD_EXTRA_STORAGE_KEY,
  DASHBOARD_PREFERENCES_STORAGE_KEY,
} from '../../../features/dashboard/dashboardPreferences'
import initialPresets from './initialPresets.fixture.json'
import { DASHBOARD_COLUMN_STORAGE_KEY } from '../../../features/dashboard/dashboardTableColumns'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import { activityTypes } from '../../utils/activityTypes'
import {
  chooseView,
  clickInChip,
  chooseSetting,
  clickInViewList,
  closeChip,
  createView,
  expectChosenView,
  expectNoChosenView,
  openChip,
  openViewList,
  toggleColumn,
} from '../../utils/viewBar'

const ACTIVITIES = 'useDashboardDataActivitiesQuery'
const BODY_STATS = 'useDashboardDataBodyStatsQuery'
const EVENTS = 'useDashboardDataEventsQuery'
const OPTIONS = 'useDashboardFilterOptionsQuery'

const noMore = { endCursor: null, hasNextPage: false }

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const activity = (date: string, distance: number, tss: number | null) => ({
  date,
  time: 3600,
  distance,
  elevationGain: 100,
  tss,
})

const body = (date: string, weight: number) => ({
  date,
  weight,
  bodyFatPercentage: 15,
  musclePercentage: 40,
  waterPercentage: 60,
  boneMass: 3,
})

const isWarmUp = (variables: unknown) => JSON.stringify(variables).includes('"tss":{"neq":null}')

const handler =
  (overrides: Record<string, unknown> = {}) =>
  (operation: string, variables: unknown = {}) => {
    if (operation === ACTIVITIES && isWarmUp(variables) && !overrides[ACTIVITIES]) {
      return { data: { activities: { nodes: [], pageInfo: noMore } } }
    }
    const responses: Record<string, unknown> = {
      [ACTIVITIES]: {
        data: {
          activities: {
            nodes: [
              activity('2026-11-03T10:00:00Z', 40, 80),
              activity('2026-11-04T10:00:00Z', 20, 40),
              activity('2026-11-11T10:00:00Z', 30, null),
            ],
            pageInfo: noMore,
          },
        },
      },
      [BODY_STATS]: {
        data: {
          bodyStats: {
            nodes: [body('2026-11-03T08:00:00Z', 71), body('2026-11-05T08:00:00Z', 73)],
            pageInfo: noMore,
          },
        },
      },
      [EVENTS]: {
        data: {
          events: {
            nodes: [
              {
                id: 'e1',
                name: 'Sturz am Pass',
                type: { color: 'ORANGE' },
                startDate: '2026-11-04',
                endDate: null,
              },
            ],
            pageInfo: noMore,
          },
        },
      },
      [OPTIONS]: {
        data: {
          activityTypes,
          tags: { nodes: [{ id: 't1', name: 'Rennen' }], pageInfo: noMore },
        },
      },
      ...overrides,
    }
    return (
      responses[operation] ?? savedViews.handle(operation, variables as Record<string, unknown>)
    )
  }

const cell = (grid: HTMLElement, rowId: string, column: string) =>
  grid.querySelector(`[row-id="${rowId}"] [col-id="${column}"]`)

const path = '/?from=2026-11-01&to=2026-11-30&group=week'

const storedCharts = () =>
  JSON.parse(window.localStorage.getItem(DASHBOARD_EXTRA_STORAGE_KEY) ?? '{}').charts

const savedFilters = () =>
  (savedViews.of('DASHBOARD')[0]?.data as { filters: Record<string, unknown> }).filters

const twoCharts = JSON.stringify({
  charts: [
    { id: 'a', metrics: ['track.distance'] },
    { id: 'b', metrics: ['fitness.ctl'] },
  ],
})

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

const inLastYear = (variables: unknown) => JSON.stringify(variables).includes('2025-')

const compareHandler =
  (rangeB: Record<string, unknown> = {}) =>
  (operation: string, variables: unknown = {}) => {
    const savedView = savedViews.handle(operation, variables as Record<string, unknown>)
    if (savedView) return savedView
    if (!inLastYear(variables)) return handler()(operation, variables)
    const responses: Record<string, unknown> = {
      [ACTIVITIES]: {
        data: {
          activities: {
            nodes: isWarmUp(variables) ? [] : [activity('2025-11-04T10:00:00Z', 50, 90)],
            pageInfo: noMore,
          },
        },
      },
      [BODY_STATS]: { data: { bodyStats: { nodes: [], pageInfo: noMore } } },
      [EVENTS]: { data: { events: { nodes: [], pageInfo: noMore } } },
      ...rangeB,
    }
    return responses[operation]
  }

const lastYearPath = `${path}&compare=lastYear`

describe('DashboardPage compare mode', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    window.localStorage.clear()
    mockGridViewport()
  })

  it('loads nothing for a second range while compare mode is off', async () => {
    const { calls } = renderWithRelay(<DashboardPage />, compareHandler(), { path })
    await screen.findByRole('grid')

    expect([...calls(ACTIVITIES), ...calls(BODY_STATS), ...calls(EVENTS)].some(inLastYear)).toBe(
      false,
    )
    expect(screen.queryByRole('region', { name: /Zeitraum B/ })).not.toBeInTheDocument()
  })

  it('shows the same period last year beside the range', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), { path })
    await screen.findByRole('grid')

    await chooseSetting(user, 'Vorjahreszeitraum')

    const rangeA = await screen.findByRole('region', {
      name: 'Zeitraum A: 01.11.2026 – 30.11.2026',
    })
    const rangeB = screen.getByRole('region', { name: 'Zeitraum B: 01.11.2025 – 30.11.2025' })
    expect(router.state.location.search).toContain('compare=lastYear')

    const gridA = await within(rangeA).findByRole('grid')
    const gridB = await within(rangeB).findByRole('grid')
    await waitFor(() => expect(cell(gridB, '2025-11-03', 'distance')).not.toBeNull())
    expect(cell(gridB, '2025-11-03', 'distance')).toHaveTextContent('50.0')
    await waitFor(() => expect(cell(gridA, '2026-11-02', 'distance')).not.toBeNull())
    expect(cell(gridA, '2026-11-02', 'distance')).toHaveTextContent('60.0')
  })

  it('places the comparison range before the main range and titles both by their dates', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })

    const rangeB = await screen.findByRole('region', { name: /Zeitraum B/ })
    const rangeA = screen.getByRole('region', { name: /Zeitraum A/ })
    expect(rangeB.compareDocumentPosition(rangeA) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(rangeB).getByText('01.11.2025 – 30.11.2025')).toBeInTheDocument()
    expect(within(rangeA).getByText('01.11.2026 – 30.11.2026')).toBeInTheDocument()
    expect(screen.queryByText('Zeitraum A')).not.toBeInTheDocument()
    expect(screen.queryByText('Zeitraum B')).not.toBeInTheDocument()
  })

  it('asks the server for both ranges, warm-up included', async () => {
    const { calls } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: lastYearPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })

    await waitFor(() => expect(calls(ACTIVITIES).filter(inLastYear)).toHaveLength(2))
    expect(calls(ACTIVITIES).filter(inLastYear).filter(isWarmUp)).toHaveLength(1)
    expect(calls(BODY_STATS).filter(inLastYear)).toHaveLength(1)
    expect(JSON.stringify(calls(EVENTS).filter(inLastYear)[0])).toContain(
      '"startDate":{"lte":"2025-11-30"}',
    )
  })

  it('applies the type filter to both ranges', async () => {
    const { calls, user } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: lastYearPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })

    await clickInChip(user, 'Filter', 'Indoor')

    await waitFor(() => {
      const indoor = calls(ACTIVITIES).filter((variables) =>
        JSON.stringify(variables).includes('"type":{"id":{"in":["type-indoor"]}}'),
      )
      expect(indoor.filter(inLastYear)).toHaveLength(2)
      expect(indoor.filter((variables) => !inLastYear(variables))).toHaveLength(2)
    })
  })

  it('compares with the previous period', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), { path: `${path}&compare=previous` })

    expect(
      await screen.findByRole('region', { name: 'Zeitraum B: 02.10.2026 – 31.10.2026' }),
    ).toBeInTheDocument()
  })

  it('shows an empty state for a range without data', async () => {
    renderWithRelay(
      <DashboardPage />,
      compareHandler({
        [ACTIVITIES]: { data: { activities: { nodes: [], pageInfo: noMore } } },
      }),
      { path: lastYearPath },
    )

    const rangeB = await screen.findByRole('region', { name: /Zeitraum B/ })
    expect(
      await within(rangeB).findByText(
        'In diesem Zeitraum gibt es keine Aktivitäten, Messungen oder Events.',
      ),
    ).toBeInTheDocument()
    const rangeA = screen.getByRole('region', { name: /Zeitraum A/ })
    expect(within(rangeA).queryByText(/In diesem Zeitraum gibt es keine/)).not.toBeInTheDocument()
  })

  it('turns compare mode off again', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: lastYearPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })

    await chooseSetting(user, 'Aus')

    await waitFor(() =>
      expect(screen.queryByRole('region', { name: /Zeitraum B/ })).not.toBeInTheDocument(),
    )
    expect(router.state.location.search).not.toContain('compare')
  })

  it('offers no comparison without a start date', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: '/?from=1900-01-01&to=2026-11-30&group=week',
    })
    await screen.findByRole('grid')
    await openChip(user, 'Darstellung')

    expect(screen.getByRole('radio', { name: 'Vorjahreszeitraum' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: 'Vorperiode' })).toBeDisabled()
    expect(screen.getByText('Ohne Startdatum ist kein Vergleich möglich.')).toBeInTheDocument()
  })

  it('lets the user leave a saved preset by choosing none, without auto-selecting it again', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await createView(user, 'Vorjahr')
    await expectChosenView('Vorjahr')

    await clickInViewList(user, 'Keine Ansicht')

    await expectNoChosenView()
    const popover = await openViewList(user)
    expect(within(popover).getByRole('button', { name: 'Löschen' })).toBeDisabled()
  })

  it('saves the comparison in a preset', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })

    await createView(user, 'Vorjahr')

    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(1))
    expect(savedFilters()).toMatchObject({ compare: 'lastYear' })
    await expectChosenView('Vorjahr')
  })
})

const rowsOf = (grid: HTMLElement, rowId: string) => [
  ...grid.querySelectorAll(`.ag-row[row-id="${rowId}"]`),
]

const isActive = (grid: HTMLElement, rowId: string) => {
  const rows = rowsOf(grid, rowId)
  return rows.length > 0 && rows.every((row) => row.classList.contains('dashboard-row-active'))
}

const gridsWith = async (rowA: string, rowB: string) => {
  const gridA = await within(await screen.findByRole('region', { name: /Zeitraum A/ })).findByRole(
    'grid',
  )
  const gridB = await within(screen.getByRole('region', { name: /Zeitraum B/ })).findByRole('grid')
  await waitFor(() => expect(cell(gridA, rowA, 'period')).not.toBeNull())
  await waitFor(() => expect(cell(gridB, rowB, 'period')).not.toBeNull())
  return { gridA, gridB }
}

describe('DashboardPage hovered bucket', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    window.localStorage.clear()
    mockGridViewport()
  })

  it('highlights the hovered row only, without compare mode', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    const grid = await screen.findByRole('grid')
    await waitFor(() => expect(cell(grid, '2026-11-02', 'period')).not.toBeNull())

    await user.hover(cell(grid, '2026-11-02', 'period') as HTMLElement)

    await waitFor(() => expect(isActive(grid, '2026-11-02')).toBe(true))
    expect(isActive(grid, '2026-11-09')).toBe(false)
  })

  it('highlights the same calendar week last year when the ranges start in different weeks', async () => {
    // 31.08.2026 is a Monday (CW 36), 31.08.2025 a Sunday, so range B starts with CW 35.
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: '/?from=2026-08-31&to=2026-11-29&group=week&compare=lastYear',
    })
    const { gridA, gridB } = await gridsWith('2026-09-28', '2025-09-29')

    await user.hover(cell(gridB, '2025-09-29', 'period') as HTMLElement)

    await waitFor(() => expect(isActive(gridA, '2026-09-28')).toBe(true))
    expect(isActive(gridA, '2026-10-05')).toBe(false)
  })

  it('marks nothing in the main range for a week it does not contain', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), {
      path: '/?from=2026-08-31&to=2026-11-29&group=week&compare=lastYear',
    })
    const { gridA } = await gridsWith('2026-09-28', '2025-09-29')

    hoverBucket(trackChartOf('Zeitraum B'), 0, 14)

    await waitFor(() => expect(tooltipOf(trackChartOf('Zeitraum B'))).toContain('KW 35'))
    expect(tooltipOf(trackChartOf('Zeitraum A'))).toBe('')
    expect(gridA.querySelectorAll('.dashboard-row-active')).toHaveLength(0)
  })

  it('pairs the buckets of the previous period by their position', async () => {
    // 02.09.2026 is a Wednesday; the previous period runs from 05.06.2026 to 01.09.2026.
    const activities = [
      activity('2026-06-10T10:00:00Z', 30, 50),
      activity('2026-11-03T10:00:00Z', 40, 80),
    ]
    renderWithRelay(
      <DashboardPage />,
      handler({
        [ACTIVITIES]: { data: { activities: { nodes: activities, pageInfo: noMore } } },
      }),
      { path: '/?from=2026-09-02&to=2026-11-29&group=week&compare=previous' },
    )
    await gridsWith('2026-11-23', '2026-08-31')

    hoverBucket(trackChartOf('Zeitraum B'), 0, 14)

    await waitFor(() => expect(tooltipOf(trackChartOf('Zeitraum A'))).toContain('KW 36'))
    expect(tooltipOf(trackChartOf('Zeitraum B'))).toContain('KW 23')
  })

  it('highlights the same calendar week in both ranges and clears it again', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: lastYearPath,
    })
    const gridA = await within(
      await screen.findByRole('region', { name: /Zeitraum A/ }),
    ).findByRole('grid')
    const gridB = await within(screen.getByRole('region', { name: /Zeitraum B/ })).findByRole(
      'grid',
    )
    await waitFor(() => expect(cell(gridA, '2026-11-02', 'period')).not.toBeNull())
    await waitFor(() => expect(cell(gridB, '2025-11-03', 'period')).not.toBeNull())

    const hovered = cell(gridA, '2026-11-02', 'period') as HTMLElement
    await user.hover(hovered)

    await waitFor(() => expect(isActive(gridB, '2025-11-03')).toBe(true))
    expect(isActive(gridA, '2026-11-02')).toBe(true)
    expect(isActive(gridB, '2025-11-10')).toBe(false)

    fireEvent.mouseLeave(cell(gridA, '2026-11-02', 'period') as HTMLElement)

    await waitFor(() => expect(isActive(gridB, '2025-11-03')).toBe(false))
    expect(isActive(gridA, '2026-11-02')).toBe(false)
  })

  it('highlights the rows of both ranges for the bucket hovered in a chart', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    const { gridA, gridB } = await tablesOf()

    hoverBucket(trackChartOf('Zeitraum A'), 1, 6)

    await waitFor(() => expect(isActive(gridA, '2026-11-02')).toBe(true))
    expect(isActive(gridB, '2025-11-03')).toBe(true)
    expect(isActive(gridA, '2026-11-09')).toBe(false)
  })

  it('shows the bucket hovered in a table in the charts of both ranges', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    const { gridA } = await tablesOf()

    await user.hover(cell(gridA, '2026-11-02', 'period') as HTMLElement)

    await waitFor(() => expect(tooltipOf(trackChartOf('Zeitraum B'))).toContain('KW 45'))
    expect(tooltipOf(trackChartOf('Zeitraum A'))).toContain('KW 45')
  })

  it('moves the chart tooltip to the row hovered in a table after the chart was hovered', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    const { gridA } = await tablesOf()
    const chartB = trackChartOf('Zeitraum B')
    hoverBucket(chartB, 3, 5)
    await waitFor(() => expect(tooltipOf(chartB)).toContain('KW 47'))
    fireEvent.mouseLeave(chartB)

    await user.hover(cell(gridA, '2026-11-02', 'period') as HTMLElement)

    await waitFor(() => expect(tooltipOf(trackChartOf('Zeitraum B'))).toContain('KW 45'))
  })
})

/** The track chart of a compare panel; its plot spans x = 44 to x = 792 of the 800 px wide chart. */
const trackChartOf = (range: string) =>
  within(screen.getByRole('region', { name: new RegExp(range) }))
    .getByRole('img', { name: /^Diagramm:/ })
    .querySelector('.recharts-wrapper') as HTMLElement

const hoverBucket = (chart: HTMLElement, index: number, bucketCount: number) =>
  fireEvent.mouseMove(chart, {
    clientX: 44 + ((792 - 44) / bucketCount) * (index + 0.5),
    clientY: 100,
  })

const tooltipOf = (chart: HTMLElement) =>
  chart.closest('[role="img"]')?.querySelector(`.${ACTIVE_BUCKET_CLASS}`)?.textContent ?? ''

const tablesOf = async () => {
  const gridA = await within(await screen.findByRole('region', { name: /Zeitraum A/ })).findByRole(
    'grid',
  )
  const gridB = await within(screen.getByRole('region', { name: /Zeitraum B/ })).findByRole('grid')
  await waitFor(() => expect(cell(gridA, '2026-11-02', 'period')).not.toBeNull())
  await waitFor(() => expect(cell(gridB, '2025-11-03', 'period')).not.toBeNull())
  return { gridA, gridB }
}

const headerSort = (grid: HTMLElement, column: string) =>
  grid.querySelector(`.ag-header-cell[col-id="${column}"]`)?.getAttribute('aria-sort')

describe('DashboardPage synced tables', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    window.localStorage.clear()
    mockGridViewport()
  })

  it('sorts both tables the same way', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    const { gridA, gridB } = await tablesOf()
    expect(headerSort(gridB, 'period')).toBe('descending')

    await user.click(
      gridA.querySelector(
        '.ag-header-cell[col-id="distance"] .ag-header-cell-label',
      ) as HTMLElement,
    )

    await waitFor(() => expect(headerSort(gridB, 'distance')).toBe('ascending'))
    expect(headerSort(gridA, 'distance')).toBe('ascending')
    expect(headerSort(gridB, 'period')).not.toBe('descending')
  })

  it('shows and hides the same columns in both tables', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    await tablesOf()
    const rangeA = screen.getByRole('region', { name: /Zeitraum A/ })
    const rangeB = screen.getByRole('region', { name: /Zeitraum B/ })

    await toggleColumn(user, 'Distanz [km]')

    await waitFor(() => {
      expect(cell(within(rangeA).getByRole('grid'), '2026-11-02', 'distance')).toBeNull()
      expect(cell(within(rangeB).getByRole('grid'), '2025-11-03', 'distance')).toBeNull()
    })
  })

  it('scrolls the other table along with the one in use', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    const { gridA, gridB } = await tablesOf()
    const viewportA = gridA.closest('.ag-grid-viewport') ?? gridA.querySelector('.ag-grid-viewport')
    const viewportB = gridB.closest('.ag-grid-viewport') ?? gridB.querySelector('.ag-grid-viewport')
    if (!(viewportA instanceof HTMLElement) || !(viewportB instanceof HTMLElement)) {
      throw new Error('The grid viewport was not found.')
    }

    fireEvent.mouseEnter(viewportA)
    viewportA.scrollTop = 40
    viewportA.scrollLeft = 30
    fireEvent.scroll(viewportA)

    await waitFor(() => expect(viewportB.scrollTop).toBe(40))
    expect(viewportB.scrollLeft).toBe(30)
  })

  it('does not pass on scrolling of the table that follows', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    const { gridA, gridB } = await tablesOf()
    const viewportA = gridA.closest('.ag-grid-viewport') as HTMLElement
    const viewportB = gridB.closest('.ag-grid-viewport') as HTMLElement

    fireEvent.mouseEnter(viewportA)
    viewportB.scrollTop = 25
    fireEvent.scroll(viewportB)

    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(viewportA.scrollTop).toBe(0)
  })
})

const rowsPath = `${lastYearPath}&layout=rows`

const follows = (first: Element, second: Element) =>
  (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

/** The splitters are hidden below the lg breakpoint, which jsdom applies, so they have no accessible name. */
const splittersOf = () =>
  screen
    .queryAllByRole('separator', { hidden: true })
    .filter((splitter) => splitter.getAttribute('aria-label') === 'Breite der Tabelle')

describe('DashboardPage layouts', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    window.localStorage.clear()
    mockGridViewport()
  })

  it('switches between side by side and stacked without compare mode', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), { path })
    await openChip(user, 'Darstellung')
    expect(screen.getByRole('radio', { name: 'Nebeneinander' })).toBeChecked()

    await user.click(screen.getByRole('radio', { name: 'Untereinander' }))

    await waitFor(() => expect(router.state.location.search).toContain('layout=rows'))
    expect(screen.getByRole('radio', { name: 'Untereinander' })).toBeChecked()
    await closeChip(user)
    const grid = await screen.findByRole('grid')
    expect(follows(grid, screen.getByRole('img', { name: /^Diagramm:/ }))).toBe(true)

    await chooseSetting(user, 'Nebeneinander')

    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))
  })

  it('stacks Range A above Range B, each with its table left of its charts', async () => {
    window.localStorage.setItem(DASHBOARD_EXTRA_STORAGE_KEY, twoCharts)
    renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    const rangeA = await screen.findByRole('region', { name: /Zeitraum A/ })
    const rangeB = screen.getByRole('region', { name: /Zeitraum B/ })

    expect(follows(rangeA, rangeB)).toBe(true)
    for (const [range, dates] of [
      [rangeA, '01.11.2026 – 30.11.2026'],
      [rangeB, '01.11.2025 – 30.11.2025'],
    ] as const) {
      await within(range).findByRole('grid')
      expect(
        within(range)
          .getAllByRole('heading', { level: 2 })
          .map((heading) => heading.textContent),
      ).toEqual([dates, 'Diagramm 1', 'Diagramm 2'])
      expect(within(range).getAllByText(dates)).toHaveLength(1)
    }
  })

  it('saves and restores the stacked layout with a preset', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: rowsPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })

    await createView(user, 'Zeilen')
    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(1))
    expect(savedFilters()).toMatchObject({ layout: 'rows' })

    await chooseSetting(user, 'Nebeneinander')
    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))
    expect(await screen.findByRole('button', { name: 'Wiederherstellen' })).toBeInTheDocument()
    await clickInViewList(user, 'Keine Ansicht')
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Verwerfen' }),
    )
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await chooseView(user, 'Zeilen')

    await waitFor(() => expect(router.state.location.search).toContain('layout=rows'))
    const popover = await openChip(user, 'Darstellung')
    expect(within(popover).getByRole('radio', { name: 'Untereinander' })).toBeChecked()
  })

  it('saves a changed view at once, takes the save back and renames it', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: rowsPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await createView(user, 'Zeilen')
    await expectChosenView('Zeilen')

    await chooseSetting(user, 'Nebeneinander')
    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))
    await user.click(await screen.findByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(savedFilters()).toMatchObject({ layout: 'columns' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Die Ansicht wurde gespeichert.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Rückgängig' }))
    await waitFor(() => expect(savedFilters()).toMatchObject({ layout: 'rows' }))

    await clickInViewList(user, 'Umbenennen')
    const name = screen.getByRole('textbox', { name: 'Name der Ansicht' })
    expect(name).toHaveValue('Zeilen')
    await user.clear(name)
    await user.type(name, 'Spalten{Enter}')

    await waitFor(() => expect(savedViews.of('DASHBOARD')[0]?.name).toBe('Spalten'))
    expect(savedFilters()).toMatchObject({ layout: 'rows' })
  })

  /** Picks a colour from the dot of a view in the view list and closes the list again. */
  async function pickColor(user: UserEvent, view: string, color: string) {
    const list = await openViewList(user)
    await user.click(within(list).getByRole('button', { name: `Farbe von ${view} wählen` }))
    await user.click(await screen.findByRole('button', { name: color }))
    await closeChip(user)
  }

  it('colours a view without saving or dropping its unsaved changes', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: rowsPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await createView(user, 'Zeilen')
    await chooseSetting(user, 'Nebeneinander')
    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))

    await pickColor(user, 'Zeilen', 'Rot')

    await waitFor(() => expect(savedViews.of('DASHBOARD')[0]?.color).toBe('RED'))
    expect(savedFilters()).toMatchObject({ layout: 'rows' })
    expect(screen.getByRole('button', { name: 'Wiederherstellen' })).toBeEnabled()
  })

  it('keeps the colour in a copy and when a delete is taken back', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await createView(user, 'Zeilen')
    await pickColor(user, 'Zeilen', 'Rot')

    await clickInViewList(user, 'Kopieren')
    await expectChosenView('Zeilen (Kopie)')
    expect(savedViews.of('DASHBOARD').map(({ color }) => color)).toEqual(['RED', 'RED'])

    await clickInViewList(user, 'Löschen')
    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(1))
    await user.click(screen.getByRole('button', { name: 'Rückgängig' }))

    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(2))
    expect(savedViews.of('DASHBOARD').map(({ color }) => color)).toEqual(['RED', 'RED'])
  })

  it('copies the selected preset and selects the copy', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    const popover = await openViewList(user)
    expect(within(popover).getByRole('button', { name: 'Kopieren' })).toBeDisabled()
    await closeChip(user)
    await createView(user, 'Zeilen')
    await expectChosenView('Zeilen')

    await clickInViewList(user, 'Kopieren')

    await expectChosenView('Zeilen (Kopie)')
    expect(savedViews.of('DASHBOARD').map(({ name }) => name)).toEqual(['Zeilen', 'Zeilen (Kopie)'])
    expect(screen.getByText('Die Ansicht wurde kopiert.')).toBeInTheDocument()
  })

  it('deletes a view at once and brings it back with undo', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await createView(user, 'Zeilen')
    await expectChosenView('Zeilen')

    await clickInViewList(user, 'Löschen')

    await waitFor(() => expect(savedViews.of('DASHBOARD')).toEqual([]))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText('„Zeilen“ gelöscht.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Rückgängig' }))

    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(1))
    await expectChosenView('Zeilen')
  })

  it('asks before it leaves a modified view and says nothing more after discard', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: rowsPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    for (const viewName of ['Zeilen', 'Zweite']) await createView(user, viewName)
    await expectChosenView('Zweite')
    await chooseSetting(user, 'Nebeneinander')
    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))

    await chooseView(user, 'Zeilen')
    const question = await screen.findByRole('alertdialog', { name: 'Ungespeicherte Änderungen' })
    expect(router.state.location.search).not.toContain('layout')
    await user.click(within(question).getByRole('button', { name: 'Verwerfen' }))

    await waitFor(() => expect(router.state.location.search).toContain('layout=rows'))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await expectChosenView('Zeilen')
    expect(screen.queryByRole('button', { name: 'Rückgängig' })).not.toBeInTheDocument()
  })
})

describe('DashboardPage body measurements', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    window.localStorage.clear()
    mockGridViewport()
  })

  const withoutBodyColumns = () =>
    window.localStorage.setItem(
      DASHBOARD_COLUMN_STORAGE_KEY,
      JSON.stringify(['weight', 'muscle'].map((colId) => ({ colId, width: 120, hide: true }))),
    )

  it('asks for the measurements of the shown columns only', async () => {
    const { calls } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await waitFor(() => expect(calls(BODY_STATS)).toHaveLength(1))
    expect(calls(BODY_STATS)[0]).toMatchObject({
      weight: true,
      bodyFat: false,
      muscle: true,
      water: false,
      bone: false,
    })
  })

  it('loads no measurements until a column or chart shows one, and keeps the table meanwhile', async () => {
    withoutBodyColumns()
    const { calls, user } = renderWithRelay(<DashboardPage />, handler(), { path })
    const grid = await screen.findByRole('grid')
    await waitFor(() => expect(cell(grid, '2026-11-02', 'count')).not.toBeNull())
    expect(calls(BODY_STATS)).toHaveLength(0)

    await toggleColumn(user, 'Gewicht [kg]')

    await waitFor(() => expect(calls(BODY_STATS)).toHaveLength(1))
    expect(calls(BODY_STATS)[0]).toMatchObject({ weight: true, muscle: false })
    expect(screen.getByRole('grid')).toBe(grid)
  })

  it('does not load again when a column that was loaded is hidden and shown again', async () => {
    const { calls, user } = renderWithRelay(<DashboardPage />, handler(), { path })
    const grid = await screen.findByRole('grid')
    await waitFor(() => expect(cell(grid, '2026-11-02', 'weight')).toHaveTextContent('72.0'))

    await toggleColumn(user, 'Gewicht [kg]')
    await waitFor(() => expect(cell(grid, '2026-11-02', 'weight')).toBeNull())
    await toggleColumn(user, 'Gewicht [kg]')

    await waitFor(() => expect(cell(grid, '2026-11-02', 'weight')).toHaveTextContent('72.0'))
    expect(calls(BODY_STATS)).toHaveLength(1)
  })

  it('loads the dates alone for all data, which start at the first measurement', async () => {
    withoutBodyColumns()
    const { calls } = renderWithRelay(<DashboardPage />, handler(), {
      path: '/?period=all&group=month',
    })
    await screen.findByRole('grid')

    await waitFor(() => expect(calls(BODY_STATS)).toHaveLength(1))
    expect(calls(BODY_STATS)[0]).toMatchObject({ weight: false, muscle: false, bone: false })
  })

  it('draws no chart for all data before the measurement dates are known', async () => {
    withoutBodyColumns()
    const pending = new Promise<never>(() => {})
    const { calls } = renderWithRelay(<DashboardPage />, handler({ [BODY_STATS]: pending }), {
      path: '/?period=all&group=month',
    })
    await waitFor(() => expect(calls(ACTIVITIES).length).toBeGreaterThan(0))
    await waitFor(() => expect(calls(EVENTS).length).toBeGreaterThan(0))

    // Longer than a card needs to draw its chart once its data is there.
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})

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
  [...grid.querySelectorAll('.ag-header-cell[col-id]')].map((header) =>
    header.getAttribute('col-id'),
  )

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

  it.each(initialPresets)(
    'does not show the freshly chosen preset $germanName as changed',
    async ({ germanName, data }) => {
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
    },
  )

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
