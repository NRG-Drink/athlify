import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../../../features/dashboard/DashboardPage'
import { DASHBOARD_EXTRA_STORAGE_KEY } from '../../../features/dashboard/dashboardPreferences'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import {
  chooseView,
  chooseSetting,
  clickInViewList,
  closeChip,
  createView,
  expectChosenView,
  openChip,
} from '../../utils/viewBar'
import { dashboardHandlers, lastYearPath, path, twoCharts } from '../../utils/dashboardPage'

let savedViews = createSavedViewsServer()

beforeEach(() => {
  savedViews = createSavedViewsServer()
})

const { handler, compareHandler } = dashboardHandlers(() => savedViews)

const savedFilters = () =>
  (savedViews.of('DASHBOARD')[0]?.data as { filters: Record<string, unknown> }).filters

const rowsPath = `${lastYearPath}&layout=rows`

const stackedPath = `${path}&layout=rows`

const follows = (first: Element, second: Element) =>
  (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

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
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), {
      path: stackedPath,
    })
    await screen.findByRole('grid')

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
    const { user, router } = renderWithRelay(<DashboardPage />, handler(), {
      path: stackedPath,
    })
    await screen.findByRole('grid')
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
})
