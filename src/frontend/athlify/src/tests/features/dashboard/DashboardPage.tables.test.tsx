import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import { toggleColumn } from '../../utils/viewBar'
import {
  cell,
  dashboardHandlers,
  headerSort,
  lastYearPath,
  tablesOf,
} from '../../utils/dashboardPage'

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const { compareHandler } = dashboardHandlers(() => savedViews)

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
