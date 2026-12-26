import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import { DASHBOARD_COLUMN_STORAGE_KEY } from '../../../features/dashboard/dashboardTableColumns'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import { toggleColumn } from '../../utils/viewBar'
import {
  ACTIVITIES,
  BODY_STATS,
  EVENTS,
  cell,
  dashboardHandlers,
  path,
} from '../../utils/dashboardPage'

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const { handler } = dashboardHandlers(() => savedViews)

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
