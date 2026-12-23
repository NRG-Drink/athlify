import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { GridViewBar } from '../../components/ag-grid/GridViewBar'
import type { GridPageFilterControls } from '../../components/ag-grid/useGridPageState'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { closeChip, openChip } from '../utils/viewBar'

type View = { id: string; name: string }

function filterControls(): GridPageFilterControls {
  return {
    quickFilter: '',
    fromFilter: '',
    toFilter: '',
    columnFilterIds: [],
    onRemoveColumnFilter: vi.fn(),
    onClearPeriod: vi.fn(),
    onQuickFilterChange: vi.fn(),
    onFromFilterChange: vi.fn(),
    onToFilterChange: vi.fn(),
    onFilterYearToDate: vi.fn(),
    onResetFilters: vi.fn(),
  }
}

const views: SavedViewControls<View> = {
  items: [{ id: 'a', name: 'Woche' }],
  selectedId: '',
  isModified: false,
  status: 'ready',
  isSaving: false,
  changeError: null,
  notice: null,
  canSave: true,
  onApply: vi.fn(),
  onDiscard: vi.fn(),
  onCreate: vi.fn(async () => true),
  onCopy: vi.fn(async () => true),
  onSave: vi.fn(async () => true),
  onDelete: vi.fn(async () => true),
  undo: null,
  onRename: vi.fn(async () => true),
  onUndo: vi.fn(async () => {}),
  onDismissUndo: vi.fn(),
  onReorder: vi.fn(async () => true),
  onRetry: vi.fn(),
}

function renderBar({
  values = {},
  columnState = [],
}: {
  values?: Partial<GridPageFilterControls>
  columnState?: { colId: string; hide: boolean }[]
} = {}) {
  const user = userEvent.setup()
  const filters = { ...filterControls(), ...values }
  const onColumnVisibleChange = vi.fn()
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <ChakraProviderAthlify>
          <GridViewBar
            namespace="events"
            filters={filters}
            views={views}
            columnIds={['name', 'date']}
            columnState={columnState}
            onColumnVisibleChange={onColumnVisibleChange}
          />
        </ChakraProviderAthlify>
      ),
    },
  ])
  render(<RouterProvider router={router} />)
  const chip = (name: string) => screen.getByRole('button', { name })
  return { user, filters, chip, onColumnVisibleChange }
}

describe('GridViewBar', () => {
  it('counts the search and the column filters on the filter chip, not the date range', () => {
    const { chip } = renderBar({
      values: { columnFilterIds: ['name'], quickFilter: 'Tour', fromFilter: '2026-01-05' },
    })

    expect(chip('Filter 2 aktiv')).toBeInTheDocument()
    expect(chip('Zeitraum ab 05.01.2026')).toBeInTheDocument()
  })

  it('names an unfiltered page', () => {
    const { chip } = renderBar()

    expect(chip('Filter Keine')).toBeInTheDocument()
    expect(chip('Zeitraum Alle')).toBeInTheDocument()
  })

  it('lists the column filters and removes one of them', async () => {
    const { user, filters } = renderBar({ values: { columnFilterIds: ['name'] } })

    const popover = await openChip(user, 'Filter')
    await user.click(within(popover).getByRole('button', { name: 'Filter Name entfernen' }))

    expect(filters.onRemoveColumnFilter).toHaveBeenCalledWith('name')
  })

  it('passes the search and the reset to the page', async () => {
    const { user, filters } = renderBar()

    const popover = await openChip(user, 'Filter')
    await user.type(within(popover).getByRole('textbox', { name: 'Schnellfilter' }), 'A')
    await user.click(within(popover).getByRole('button', { name: 'Filter zurücksetzen' }))

    expect(filters.onQuickFilterChange).toHaveBeenCalledWith('A')
    expect(filters.onResetFilters).toHaveBeenCalledOnce()
  })

  it('commits each date bound and the shortcuts to the page', async () => {
    const { user, filters } = renderBar()

    const popover = await openChip(user, 'Zeitraum')
    await user.type(within(popover).getByRole('textbox', { name: 'Von' }), '01.02.2026')
    await user.tab()
    await user.type(within(popover).getByRole('textbox', { name: 'Bis' }), '28.02.2026')
    await user.click(within(popover).getByRole('button', { name: 'Seit Jahresbeginn' }))
    await user.click(within(popover).getByRole('button', { name: 'Alle' }))

    expect(filters.onFromFilterChange).toHaveBeenLastCalledWith('2026-02-01')
    expect(filters.onToFilterChange).toHaveBeenLastCalledWith('2026-02-28')
    expect(filters.onFilterYearToDate).toHaveBeenCalledOnce()
    expect(filters.onClearPeriod).toHaveBeenCalledOnce()
  })

  it('keeps a date that is typed right before the chip is closed', async () => {
    const { user, filters } = renderBar()

    const popover = await openChip(user, 'Zeitraum')
    await user.type(within(popover).getByRole('textbox', { name: 'Von' }), '01.02.2026')
    await closeChip(user)

    await waitFor(() => expect(filters.onFromFilterChange).toHaveBeenLastCalledWith('2026-02-01'))
  })

  it('discards an invalid date when the chip is closed', async () => {
    const { user, filters } = renderBar()

    const popover = await openChip(user, 'Zeitraum')
    await user.type(within(popover).getByRole('textbox', { name: 'Von' }), '31.02.2026')
    await user.tab()
    expect(await screen.findByText('Bitte ein gültiges Datum eingeben.')).toBeInTheDocument()
    await closeChip(user)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const reopened = await openChip(user, 'Zeitraum')
    expect(within(reopened).getByRole('textbox', { name: 'Von' })).toHaveValue('')
    expect(filters.onFromFilterChange).not.toHaveBeenCalled()
  })

  it('shows the column count and hides a column', async () => {
    const { user, chip, onColumnVisibleChange } = renderBar({
      columnState: [
        { colId: 'name', hide: false },
        { colId: 'date', hide: true },
      ],
    })
    expect(chip('Darstellung 1 Spalte')).toBeInTheDocument()

    const popover = await openChip(user, 'Darstellung')
    await user.click(within(popover).getByRole('checkbox', { name: 'Name' }))

    expect(onColumnVisibleChange).toHaveBeenCalledWith('name', false)
  })
})
