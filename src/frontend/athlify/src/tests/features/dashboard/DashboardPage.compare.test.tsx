import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import {
  clickInChip,
  chooseSetting,
  clickInViewList,
  createView,
  expectChosenView,
  expectNoChosenView,
  openChip,
  openViewList,
} from '../../utils/viewBar'
import {
  ACTIVITIES,
  BODY_STATS,
  EVENTS,
  cell,
  dashboardHandlers,
  inLastYear,
  isWarmUp,
  lastYearPath,
  noMore,
  path,
} from '../../utils/dashboardPage'

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const { compareHandler } = dashboardHandlers(() => savedViews)

const savedFilters = () =>
  (savedViews.of('DASHBOARD')[0]?.data as { filters: Record<string, unknown> }).filters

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
