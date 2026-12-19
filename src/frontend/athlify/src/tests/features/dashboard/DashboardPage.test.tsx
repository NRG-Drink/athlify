import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACTIVE_BUCKET_CLASS } from '../../../components/TrendChart'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import {
  DASHBOARD_EXTRA_STORAGE_KEY,
  DASHBOARD_PREFERENCES_STORAGE_KEY,
} from '../../../features/dashboard/dashboardPreferences'
import initialPresets from './initialPresets.fixture.json'
import { DASHBOARD_COLUMN_STORAGE_KEY } from '../../../features/dashboard/dashboardTableColumns'
import { mockPhoneViewport } from '../../utils/mockViewport'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import { activityTypes } from '../../utils/activityTypes'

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

  it('names the period and the active filters on the folded panel', async () => {
    mockPhoneViewport()
    renderWithRelay(<DashboardPage />, handler(), { path: '/?period=ytd&tag=t1' })

    expect(
      await screen.findByRole('button', { name: /Ansichten & Filter.*YTD · 1 Filter aktiv/ }),
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('names the dates of a custom range on the folded panel', async () => {
    mockPhoneViewport()
    renderWithRelay(<DashboardPage />, handler(), { path })

    expect(
      await screen.findByRole('button', { name: /01\.11\.2026 – 30\.11\.2026/ }),
    ).toBeInTheDocument()
  })

  it('keeps the panel unchosen when another choice is remembered', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await user.click(screen.getByRole('button', { name: 'Aggregierte Daten' }))

    await waitFor(() =>
      expect(
        JSON.parse(window.localStorage.getItem(DASHBOARD_PREFERENCES_STORAGE_KEY) ?? '{}'),
      ).toMatchObject({ controlsOpen: null, cardsOpen: { table: false } }),
    )
  })

  it('explains the period column in a tooltip on its header', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')

    await user.hover(await screen.findByText('Zeitraum', { selector: 'span[tabindex="0"]' }))

    expect(
      await screen.findByText(/Er richtet sich nach der gewählten Gruppierung/),
    ).toBeInTheDocument()
  })

  it('offers 42 days, YTD, both halves, the full year and all data as quick ranges', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), { path })
    const periods = await screen.findByRole('group', { name: 'Zeitraum' })

    expect(
      within(periods)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['42 Tage', 'YTD', '1. Halbjahr', '2. Halbjahr', 'Ganzes Jahr', 'Alle Daten'])

    for (const [label, period] of [
      ['42 Tage', '42d'],
      ['YTD', 'ytd'],
      ['2. Halbjahr', 'secondHalf'],
      ['Ganzes Jahr', 'fullYear'],
      ['Alle Daten', 'all'],
    ]) {
      await user.click(within(periods).getByRole('button', { name: label }))

      await waitFor(() => expect(router.state.location.search).toContain(`period=${period}`))
      expect(within(periods).getByRole('button', { name: label })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    }
  })

  it('shows the half years of this year in the date fields', async () => {
    const year = new Date().getFullYear()
    const { user } = renderWithRelay(<DashboardPage />, handler(), { path })
    const periods = await screen.findByRole('group', { name: 'Zeitraum' })

    await user.click(within(periods).getByRole('button', { name: '1. Halbjahr' }))

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Von' })).toHaveValue(`01.01.${year}`),
    )
    expect(screen.getByRole('textbox', { name: 'Bis' })).toHaveValue(`30.06.${year}`)
  })

  it('shows the card controls in the title row of each card', async () => {
    renderWithRelay(<DashboardPage />, handler(), { path })
    await screen.findByRole('grid')
    const titleRowOf = (title: string) =>
      screen.getByRole('heading', { level: 2, name: title }).parentElement as HTMLElement

    const tableTitleRow = titleRowOf('Aggregierte Daten')
    expect(within(tableTitleRow).getByRole('button', { name: 'Spalten' })).toBeInTheDocument()
    expect(
      within(tableTitleRow).getByRole('button', { name: 'Spalten zurücksetzen' }),
    ).toBeInTheDocument()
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

    await user.click(screen.getByRole('button', { name: 'Spalten' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Körperfett [%]' }))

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

    await user.click(await screen.findByRole('button', { name: 'Indoor' }))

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

    await user.click(await screen.findByRole('button', { name: 'Indoor' }))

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

    await user.click(screen.getByRole('button', { name: 'Vorjahreszeitraum' }))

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

    await user.click(await screen.findByRole('button', { name: 'Indoor' }))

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

    await user.click(screen.getByRole('button', { name: 'Aus' }))

    await waitFor(() =>
      expect(screen.queryByRole('region', { name: /Zeitraum B/ })).not.toBeInTheDocument(),
    )
    expect(router.state.location.search).not.toContain('compare')
  })

  it('offers no comparison without a start date', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), {
      path: '/?from=1900-01-01&to=2026-11-30&group=week',
    })
    await screen.findByRole('grid')

    expect(screen.getByRole('button', { name: 'Vorjahreszeitraum' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Vorperiode' })).toBeDisabled()
    expect(screen.getByText('Ohne Startdatum ist kein Vergleich möglich.')).toBeInTheDocument()
  })

  it('lets the user leave a saved preset by choosing none, without auto-selecting it again', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neues Preset anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name des Presets' }), 'Vorjahr')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))
    const select = screen.getByRole('combobox', { name: 'Preset' })
    await waitFor(() => expect(select).toHaveDisplayValue('Vorjahr'))

    await user.selectOptions(select, 'Kein Preset')

    expect(select).toHaveDisplayValue('Kein Preset')
    expect(screen.getByRole('button', { name: 'Löschen' })).toBeDisabled()
  })

  it('saves the comparison in a preset', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: lastYearPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })

    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neues Preset anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name des Presets' }), 'Vorjahr')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))

    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(1))
    expect(savedFilters()).toMatchObject({ compare: 'lastYear' })
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Preset' })).toHaveDisplayValue('Vorjahr'),
    )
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

    await user.click(within(rangeA).getByRole('button', { name: 'Spalten' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Körperfett [%]' }))
    await user.keyboard('{Escape}')

    await user.click(within(rangeB).getByRole('button', { name: 'Spalten' }))
    expect(await screen.findByRole('checkbox', { name: 'Körperfett [%]' })).toBeChecked()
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
    const layouts = await screen.findByRole('group', { name: 'Anordnung' })
    expect(within(layouts).getByRole('button', { name: 'Nebeneinander' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(within(layouts).getByRole('button', { name: 'Untereinander' }))

    await waitFor(() => expect(router.state.location.search).toContain('layout=rows'))
    expect(within(layouts).getByRole('button', { name: 'Untereinander' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const grid = await screen.findByRole('grid')
    expect(follows(grid, screen.getByRole('img', { name: /^Diagramm:/ }))).toBe(true)

    await user.click(within(layouts).getByRole('button', { name: 'Nebeneinander' }))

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

    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neues Preset anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name des Presets' }), 'Zeilen')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))
    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(1))
    expect(savedFilters()).toMatchObject({ layout: 'rows' })

    await user.click(screen.getByRole('button', { name: 'Nebeneinander' }))
    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))
    const select = screen.getByRole('combobox', { name: 'Preset' })
    expect(within(select).getByRole('option', { name: 'Zeilen (geändert)' })).toBeInTheDocument()
    await user.selectOptions(select, 'Kein Preset')
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Verwerfen' }),
    )
    await user.selectOptions(select, 'Zeilen')

    await waitFor(() => expect(router.state.location.search).toContain('layout=rows'))
    expect(screen.getByRole('button', { name: 'Untereinander' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('saves a changed preset under a new name without selecting another one', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: rowsPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neues Preset anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name des Presets' }), 'Zeilen')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))
    await waitFor(() => expect(savedViews.of('DASHBOARD')).toHaveLength(1))
    const select = screen.getByRole('combobox', { name: 'Preset' })
    await waitFor(() => expect(select).toHaveDisplayValue('Zeilen'))

    await user.click(screen.getByRole('button', { name: 'Nebeneinander' }))
    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))
    expect(within(select).getByRole('option', { name: 'Zeilen (geändert)' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Speichern' }))
    const saveDialog = await screen.findByRole('dialog', { name: 'Preset speichern' })
    const name = within(saveDialog).getByRole('textbox', { name: 'Name des Presets' })
    expect(name).toHaveValue('Zeilen')
    await user.clear(name)
    await user.type(name, 'Spalten')
    await user.click(within(saveDialog).getByRole('button', { name: 'Überschreiben' }))

    await waitFor(() => expect(savedViews.of('DASHBOARD')[0]?.name).toBe('Spalten'))
    expect(savedFilters()).toMatchObject({ layout: 'columns' })
    await waitFor(() => expect(select).toHaveDisplayValue('Spalten'))
    expect(screen.getByRole('status')).toHaveTextContent('Das Preset wurde gespeichert.')
  })

  it('copies the selected preset and selects the copy', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    expect(screen.getByRole('button', { name: 'Kopieren' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neues Preset anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name des Presets' }), 'Zeilen')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))
    const select = screen.getByRole('combobox', { name: 'Preset' })
    await waitFor(() => expect(select).toHaveDisplayValue('Zeilen'))

    await user.click(screen.getByRole('button', { name: 'Kopieren' }))

    await waitFor(() => expect(select).toHaveDisplayValue('Zeilen (Kopie)'))
    expect(savedViews.of('DASHBOARD').map(({ name }) => name)).toEqual(['Zeilen', 'Zeilen (Kopie)'])
    expect(screen.getByRole('status')).toHaveTextContent('Das Preset wurde kopiert.')
  })

  it('deletes a preset only after a confirmation', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neues Preset anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name des Presets' }), 'Zeilen')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))
    const select = screen.getByRole('combobox', { name: 'Preset' })
    await waitFor(() => expect(select).toHaveDisplayValue('Zeilen'))

    await user.click(screen.getByRole('button', { name: 'Löschen' }))
    await user.click(await screen.findByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(savedViews.of('DASHBOARD')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Löschen' }))
    const confirm = await screen.findByRole('alertdialog')
    await user.click(within(confirm).getByRole('button', { name: 'Löschen' }))

    await waitFor(() => expect(savedViews.of('DASHBOARD')).toEqual([]))
    await waitFor(() => expect(select).toHaveDisplayValue('Kein Preset'))
  })

  it('asks before a modified preset is replaced by another one', async () => {
    const { user, router } = renderWithRelay(<DashboardPage />, compareHandler(), {
      path: rowsPath,
    })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    for (const presetName of ['Zeilen', 'Zweite']) {
      await user.click(screen.getByRole('button', { name: 'Neu' }))
      const dialog = await screen.findByRole('dialog', { name: 'Neues Preset anlegen' })
      await user.type(within(dialog).getByRole('textbox', { name: 'Name des Presets' }), presetName)
      await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))
      await waitFor(() =>
        expect(savedViews.of('DASHBOARD').map(({ name }) => name)).toContain(presetName),
      )
    }
    const select = screen.getByRole('combobox', { name: 'Preset' })
    await waitFor(() => expect(select).toHaveDisplayValue('Zweite'))
    await user.click(screen.getByRole('button', { name: 'Nebeneinander' }))
    await waitFor(() => expect(router.state.location.search).not.toContain('layout'))

    await user.selectOptions(select, 'Kein Preset')
    const discard = await screen.findByRole('alertdialog')
    await user.click(within(discard).getByRole('button', { name: 'Abbrechen' }))
    expect(select).toHaveDisplayValue('Zweite (geändert)')

    await user.selectOptions(select, 'Kein Preset')
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Verwerfen' }),
    )
    await waitFor(() => expect(select).toHaveDisplayValue('Kein Preset'))
  })

  it('resizes the table of every row together and remembers the width', async () => {
    renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    await screen.findByRole('region', { name: /Zeitraum B/ })
    await waitFor(() => expect(splittersOf()).toHaveLength(2))
    const splitters = splittersOf()
    expect(splitters).toHaveLength(2)
    expect(splitters[0]).toHaveAttribute('aria-valuenow', '40')

    fireEvent.keyDown(splitters[0], { key: 'ArrowRight' })

    await waitFor(() =>
      expect(splittersOf().map((splitter) => splitter.getAttribute('aria-valuenow'))).toEqual([
        '45',
        '45',
      ]),
    )
    expect(
      JSON.parse(window.localStorage.getItem(DASHBOARD_EXTRA_STORAGE_KEY) ?? '{}'),
    ).toMatchObject({ tableWidth: 45 })

    fireEvent.keyDown(splittersOf()[1], { key: 'End' })
    await waitFor(() => expect(splittersOf()[1]).toHaveAttribute('aria-valuenow', '70'))
  })

  it('gives the charts the whole row when the table is collapsed', async () => {
    const { user } = renderWithRelay(<DashboardPage />, handler(), {
      path: `${path}&layout=rows`,
    })
    await screen.findByRole('grid')
    expect(splittersOf()).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Aggregierte Daten' }))

    await waitFor(() => expect(splittersOf()).toHaveLength(0))
    expect(screen.getByRole('img', { name: /^Diagramm:/ })).toBeInTheDocument()
  })

  it('keeps hover highlighting in sync between the stacked rows', async () => {
    const { user } = renderWithRelay(<DashboardPage />, compareHandler(), { path: rowsPath })
    const { gridA, gridB } = await tablesOf()

    await user.hover(cell(gridA, '2026-11-02', 'period') as HTMLElement)

    await waitFor(() => expect(isActive(gridB, '2025-11-03')).toBe(true))
    expect(isActive(gridA, '2026-11-02')).toBe(true)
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

    await user.click(screen.getByRole('button', { name: 'Spalten' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Gewicht [kg]' }))

    await waitFor(() => expect(calls(BODY_STATS)).toHaveLength(1))
    expect(calls(BODY_STATS)[0]).toMatchObject({ weight: true, muscle: false })
    expect(screen.getByRole('checkbox', { name: 'Gewicht [kg]' })).toBeInTheDocument()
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

  const choose = async (
    user: { selectOptions: (select: Element, value: string) => unknown },
    name: string,
  ) => {
    const select = await screen.findByRole('combobox', { name: 'Preset' })
    await within(select).findByRole('option', { name })
    await user.selectOptions(select, name)
    return select
  }

  it('restores sort, columns, charts and table width, and resets them with no preset', async () => {
    savedViews = createSavedViewsServer([workspaceView])
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), { path })
    const grid = await screen.findByRole('grid')

    const select = await choose(user, 'Arbeitsplatz')

    await waitFor(() => expect(router.state.location.search).toContain('sort=distance'))
    await waitFor(() => expect(splittersOf()[0]).toHaveAttribute('aria-valuenow', '55'))
    expect(screen.getByRole('heading', { level: 2, name: 'Diagramm 2' })).toBeInTheDocument()
    const restored = screen.getByRole('grid')
    await waitFor(() => expect(columnIds(restored).slice(0, 2)).toEqual(['period', 'distance']))
    expect(columnIds(restored)).not.toContain('count')
    await waitFor(() => expect(headerSort(restored, 'distance')).toBe('ascending'))
    expect(select).toHaveDisplayValue('Arbeitsplatz')

    await user.selectOptions(select, 'Kein Preset')

    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(screen.queryByRole('heading', { level: 2, name: 'Diagramm 2' })).not.toBeInTheDocument()
    await waitFor(() => expect(columnIds(screen.getByRole('grid'))).toContain('count'))
    expect(headerSort(screen.getByRole('grid'), 'period')).toBe('descending')
    expect(grid).toBeDefined()
  })

  it.each(initialPresets)(
    'does not show the freshly chosen preset $germanName as changed',
    async ({ germanName, data }) => {
      savedViews = createSavedViewsServer([
        { id: 'initial', scope: 'DASHBOARD', name: germanName, version: 2, data },
      ])
      const { user, router } = renderWithRelay(<DashboardPage />, handler(), { path })
      await screen.findByRole('grid')

      const select = await choose(user, germanName)

      await waitFor(() =>
        expect(router.state.location.search).toContain(`period=${data.filters.period}`),
      )
      await screen.findByRole('grid')
      expect(select).toHaveDisplayValue(germanName)
      expect(screen.queryByRole('option', { name: `${germanName} (geändert)` })).toBeNull()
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

    const select = await choose(user, 'Alt')

    await waitFor(() => expect(router.state.location.search).toContain('period=all'))
    expect(router.state.location.search).toContain('sort=-distance')
    expect(screen.getByRole('heading', { level: 2, name: 'Diagramm 2' })).toBeInTheDocument()
    expect(select).toHaveDisplayValue('Alt')
  })
})
