import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { GridViewBar } from '../../components/ag-grid/GridViewBar'
import type { GridPageFilterControls } from '../../components/ag-grid/useGridPageState'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { DEFAULT_FROM } from '../../lib/period'
import { mockWideViewport } from '../utils/mockViewport'
import { closeChip, openChip } from '../utils/viewBar'

type View = { id: string; name: string }

function filterControls(): GridPageFilterControls {
  return {
    quickFilter: '',
    fromFilter: DEFAULT_FROM,
    toFilter: '',
    columnFilterIds: [],
    onRemoveColumnFilter: vi.fn(),
    onQuickFilterChange: vi.fn(),
    onFromFilterChange: vi.fn(),
    onToFilterChange: vi.fn(),
    onResetFilters: vi.fn(),
    onShowAll: vi.fn(),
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
  switchQuestion: null,
  onSaveAndSwitch: vi.fn(async () => {}),
  onDiscardAndSwitch: vi.fn(),
  onStay: vi.fn(),
  onCreate: vi.fn(async () => true),
  onCopy: vi.fn(async () => true),
  onSave: vi.fn(async () => true),
  onDelete: vi.fn(async () => true),
  undo: null,
  onRename: vi.fn(async () => true),
  onUndo: vi.fn(async () => {}),
  onDismissUndo: vi.fn(),
  onReorder: vi.fn(async () => true),
  onRecolor: vi.fn(async () => true),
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
            onColumnPinChange={vi.fn()}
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
  it('counts the column filters and an own range on the filter button, not the search', () => {
    const { chip } = renderBar({
      values: { columnFilterIds: ['name'], quickFilter: 'Tour', fromFilter: '2026-01-05' },
    })

    expect(chip('Filter 2')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Schnellfilter' })).toHaveValue('Tour')
  })

  it('offers no reset for an unfiltered page', async () => {
    const { user } = renderBar()

    const popover = await openChip(user, 'Filter')

    expect(within(popover).getByRole('button', { name: 'Filter zurücksetzen' })).toBeDisabled()
  })

  it('passes the search and the reset to the page', async () => {
    const { user, filters } = renderBar({ values: { columnFilterIds: ['name'] } })

    await user.type(screen.getByRole('textbox', { name: 'Schnellfilter' }), 'A')
    const popover = await openChip(user, 'Filter')
    await user.click(within(popover).getByRole('button', { name: 'Filter zurücksetzen' }))

    expect(filters.onQuickFilterChange).toHaveBeenCalledWith('A')
    expect(filters.onResetFilters).toHaveBeenCalledOnce()
  })

  it('puts the search, the date range and the columns on the line of a wide screen', async () => {
    mockWideViewport()
    const { user, chip } = renderBar()

    expect(screen.getByRole('textbox', { name: 'Schnellfilter' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Von' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Bis' })).toBeInTheDocument()
    expect(chip('Filter zurücksetzen')).toBeDisabled()
    await user.click(chip('Spalten'))
    expect(await screen.findByRole('checkbox', { name: 'Name' })).toBeInTheDocument()
  })

  it('commits each date bound to the page and offers no quick range', async () => {
    const { user, filters } = renderBar({ values: { fromFilter: '' } })

    const popover = await openChip(user, 'Filter')
    await user.type(within(popover).getByRole('textbox', { name: 'Von' }), '01.02.2026')
    await user.tab()
    await user.type(within(popover).getByRole('textbox', { name: 'Bis' }), '28.02.2026')
    await user.tab()

    expect(filters.onFromFilterChange).toHaveBeenLastCalledWith('2026-02-01')
    expect(filters.onToFilterChange).toHaveBeenLastCalledWith('2026-02-28')
    expect(
      within(popover).queryByRole('button', { name: /Seit Jahresbeginn|^Alle$/ }),
    ).not.toBeInTheDocument()
  })

  it('keeps a date that is typed right before the chip is closed', async () => {
    const { user, filters } = renderBar({ values: { fromFilter: '' } })

    const popover = await openChip(user, 'Filter')
    await user.type(within(popover).getByRole('textbox', { name: 'Von' }), '01.02.2026')
    await closeChip(user)

    await waitFor(() => expect(filters.onFromFilterChange).toHaveBeenLastCalledWith('2026-02-01'))
  })

  it('discards an invalid date when the chip is closed', async () => {
    const { user, filters } = renderBar({ values: { fromFilter: '' } })

    const popover = await openChip(user, 'Filter')
    await user.type(within(popover).getByRole('textbox', { name: 'Von' }), '31.02.2026')
    await user.tab()
    expect(await screen.findByText('Bitte ein gültiges Datum eingeben.')).toBeInTheDocument()
    await closeChip(user)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const reopened = await openChip(user, 'Filter')
    expect(within(reopened).getByRole('textbox', { name: 'Von' })).toHaveValue('')
    expect(filters.onFromFilterChange).not.toHaveBeenCalled()
  })

  it('hides a column', async () => {
    const { user, onColumnVisibleChange } = renderBar({
      columnState: [
        { colId: 'name', hide: false },
        { colId: 'date', hide: true },
      ],
    })

    const popover = await openChip(user, 'Darstellung')
    await user.click(within(popover).getByRole('checkbox', { name: 'Name' }))

    expect(onColumnVisibleChange).toHaveBeenCalledWith('name', false)
  })
})
