import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import {
  ACTIVITIES,
  activity,
  cell,
  dashboardHandlers,
  hoverBucket,
  lastYearPath,
  noMore,
  path,
  tablesOf,
  tooltipOf,
  trackChartOf,
} from '../../utils/dashboardPage'

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const { handler, compareHandler } = dashboardHandlers(() => savedViews)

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
