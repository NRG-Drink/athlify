import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACTIVE_BUCKET_CLASS } from '../../../components/TrendChart'
import { BodyStatsPage } from '../../../features/body-stats/BodyStatsPage'
import { formatDateTime } from '../../../lib/dates'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'

const entry = (id: string, date: string, weight: number) => ({
  id,
  date,
  weight,
  bodyFatPercentage: 15.2,
  musclePercentage: 40.3,
  waterPercentage: 60.1,
  boneMass: 3.2,
  comment: null,
})

const first = entry('bs-1', '2026-10-01T08:00:00Z', 71)
const second = entry('bs-2', '2026-10-02T08:00:00Z', 70.5)
const third = entry('bs-3', '2026-10-03T08:00:00Z', 70)
const rows = [third, second, first]

const weekMonday = entry('Qm9keVN0YXRzOjE=', '2026-03-02T08:00:00Z', 74)
const weekWednesday = entry('Qm9keVN0YXRzOjI=', '2026-03-04T08:00:00Z', 73.8)
const june = entry('Qm9keVN0YXRzOjM=', '2026-06-03T08:00:00Z', 72)
const october = entry('Qm9keVN0YXRzOjQ=', '2026-10-02T08:00:00Z', 70.5)
const longHistory = [october, june, weekWednesday, weekMonday]

const connection = (nodes: ReturnType<typeof entry>[]) => ({
  data: {
    bodyStats: {
      totalCount: nodes.length,
      nodes,
      pageInfo: { endCursor: null, hasNextPage: false },
    },
  },
})

const renderPage = (seed = rows) =>
  renderWithRelay(
    <BodyStatsPage />,
    (operation) => {
      if (operation === 'BodyStatsGridPageQuery') return connection(seed)
      if (operation === 'BodyStatsChartPageQuery') return connection([...seed].reverse())
      if (operation === 'useBodyStatsOverviewQuery') {
        return { data: { bodyStats: { totalCount: seed.length, nodes: [seed[0]] } } }
      }
      if (operation === 'useBodyStatsChartMetricsQuery') {
        return { data: { me: { id: 'u-1', bodyStatsChartMetrics: [] } } }
      }
      return undefined
    },
    { path: '/body-stats', routePath: '/body-stats' },
  )

/** The plot of the 800 px wide test chart spans x = 44 to x = 792. */
const chartPlot = async () =>
  (await screen.findByRole('img', { name: /^Diagramm: Gewicht, / })).querySelector(
    '.recharts-wrapper',
  ) as HTMLElement

const hoverBucket = (plot: HTMLElement, index: number, bucketCount: number) =>
  fireEvent.mouseMove(plot, {
    clientX: 44 + ((792 - 44) / bucketCount) * (index + 0.5),
    clientY: 100,
  })

const tooltip = () => document.querySelector(`.${ACTIVE_BUCKET_CLASS}`)?.textContent ?? ''

const rowOf = (id: string) =>
  document.querySelector(`.ag-row[row-id="${id}"]`) as HTMLElement | null

const isActive = (id: string) => rowOf(id)?.classList.contains('dashboard-row-active') ?? false

const weightCellOf = (id: string) =>
  rowOf(id)?.querySelector('[role="gridcell"][col-id="weight"]') as HTMLElement

beforeEach(() => {
  mockGridViewport()
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('BodyStatsPage chart and table link', () => {
  it('highlights the table row of the bucket hovered in the chart', async () => {
    renderPage()
    await screen.findByText(formatDateTime(new Date(third.date)))
    const plot = await chartPlot()

    hoverBucket(plot, 1, 3)
    await new Promise((r) => setTimeout(r, 300))
    console.log(
      'PLOTS',
      document.querySelectorAll('.recharts-wrapper').length,
      plot.isConnected,
      document.querySelector('[role=img]')?.getAttribute('aria-label'),
      document.querySelectorAll('.recharts-wrapper')[0]?.getBoundingClientRect().width,
    )
    console.log(
      'TOOLTIP',
      JSON.stringify(tooltip()),
      plot.getBoundingClientRect().width,
      document.querySelectorAll('.ag-row').length,
      [...document.querySelectorAll('.ag-row')]
        .map((r) => r.getAttribute('row-id') + ':' + r.className)
        .join(' | '),
    )

    await waitFor(() => expect(isActive('bs-2')).toBe(true))
    expect(isActive('bs-1')).toBe(false)
    expect(isActive('bs-3')).toBe(false)
  })

  it('moves the highlight with the pointer and clears it when the pointer leaves the chart', async () => {
    renderPage()
    await screen.findByText(formatDateTime(new Date(third.date)))
    const plot = await chartPlot()

    hoverBucket(plot, 0, 3)
    await waitFor(() => expect(isActive('bs-1')).toBe(true))
    hoverBucket(plot, 2, 3)
    await waitFor(() => expect(isActive('bs-3')).toBe(true))
    expect(isActive('bs-1')).toBe(false)

    fireEvent.mouseLeave(plot)
    await waitFor(() => expect(isActive('bs-3')).toBe(false))
  })

  it('shows the bucket of the hovered table row in the chart', async () => {
    const { user } = renderPage()
    await screen.findByText(formatDateTime(new Date(third.date)))
    await chartPlot()

    await user.hover(weightCellOf('bs-2'))

    await waitFor(() => expect(tooltip()).toContain('02.10.'))
    expect(tooltip()).not.toContain('01.10.')
    expect(isActive('bs-2')).toBe(true)
  })

  it('follows the keyboard focus in the table and clears when the pointer leaves it', async () => {
    const { user } = renderPage()
    await screen.findByText(formatDateTime(new Date(third.date)))
    await chartPlot()

    await user.hover(weightCellOf('bs-1'))
    await waitFor(() => expect(tooltip()).toContain('01.10.'))

    await user.unhover(weightCellOf('bs-1'))
    await user.hover(screen.getByRole('heading', { name: /^Diagramm/ }))

    await waitFor(() => expect(tooltip()).toBe(''))
    expect(isActive('bs-1')).toBe(false)
  })

  it('keeps the highlight on rows that scroll in after the hover', async () => {
    const { user } = renderPage()
    await screen.findByText(formatDateTime(new Date(third.date)))
    await chartPlot()

    await user.hover(weightCellOf('bs-3'))

    await waitFor(() => expect(isActive('bs-3')).toBe(true))
    expect(within(rowOf('bs-3')!).getByRole('gridcell', { name: /70/ })).toBeInTheDocument()
  })

  it('styles the highlighted row, not only marks it with a class', async () => {
    renderPage()
    await screen.findByText(formatDateTime(new Date(third.date)))
    await chartPlot()

    const rules = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .map((rule) => rule.cssText)
      .filter((text) => text.includes('.ag-row.dashboard-row-active'))

    expect(rules.some((text) => text.includes('color-palette-subtle'))).toBe(true)
  })

  describe('over a long history, grouped by week', () => {
    const renderLong = async () => {
      const rendered = renderPage(longHistory)
      await screen.findByText(formatDateTime(new Date(october.date)))
      return { ...rendered, plot: await chartPlot() }
    }

    it('highlights every row of the hovered week', async () => {
      const { plot } = await renderLong()

      hoverBucket(plot, 0, 31)

      await waitFor(() => expect(isActive('Qm9keVN0YXRzOjE=')).toBe(true))
      expect(isActive('Qm9keVN0YXRzOjI=')).toBe(true)
      expect(isActive('Qm9keVN0YXRzOjM=')).toBe(false)
      expect(isActive('Qm9keVN0YXRzOjQ=')).toBe(false)
      expect(tooltip()).toContain('KW 10')
    })

    it('shows the week of the hovered row in the chart and marks its neighbour of the same week', async () => {
      const { user } = await renderLong()

      await user.hover(weightCellOf('Qm9keVN0YXRzOjI='))

      await waitFor(() => expect(tooltip()).toContain('KW 10'))
      expect(isActive('Qm9keVN0YXRzOjE=')).toBe(true)
      expect(isActive('Qm9keVN0YXRzOjI=')).toBe(true)
      expect(isActive('Qm9keVN0YXRzOjQ=')).toBe(false)
    })
  })
})
