import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { GridPageControls } from '../../components/ag-grid/GridPageControls'
import type { GridPageFilterControls } from '../../components/ag-grid/useGridPageState'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

type View = { id: string; name: string }

function filterControls(): GridPageFilterControls {
  return {
    quickFilter: '',
    fromFilter: '',
    toFilter: '',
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
  onCreate: vi.fn(async () => true),
  onCopy: vi.fn(async () => true),
  onSave: vi.fn(async () => true),
  onDelete: vi.fn(async () => true),
  onRetry: vi.fn(),
}

function renderControls({
  columnFilterCount = 0,
  open,
  values = {},
}: {
  columnFilterCount?: number
  open?: boolean
  values?: Partial<GridPageFilterControls>
} = {}) {
  const user = userEvent.setup()
  const filters = { ...filterControls(), ...values }
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <ChakraProviderAthlify>
          <GridPageControls
            namespace="events"
            filters={filters}
            views={views}
            columnFilterCount={columnFilterCount}
            open={open}
          />
        </ChakraProviderAthlify>
      ),
    },
  ])
  render(<RouterProvider router={router} />)
  const toggle = () => screen.getByRole('button', { name: 'Ansichten & Filter' })
  return { user, filters, toggle }
}

describe('GridPageControls', () => {
  it('counts the active filters in the heading of the folded panel', () => {
    renderControls({ open: false, columnFilterCount: 1, values: { quickFilter: 'Tour' } })

    expect(screen.getByRole('button', { name: /2 Filter aktiv/ })).toBeInTheDocument()
  })

  it('counts the date range as one filter', () => {
    renderControls({
      open: false,
      values: { fromFilter: '2026-01-01', toFilter: '2026-12-31' },
    })

    expect(screen.getByRole('button', { name: /1 Filter aktiv/ })).toBeInTheDocument()
  })

  it('shows no hint without filters', () => {
    renderControls({ open: false })

    expect(screen.queryByText(/Filter aktiv/)).not.toBeInTheDocument()
  })

  it('passes the filter input and actions to the page', async () => {
    const { user, filters } = renderControls()

    await user.type(screen.getByRole('textbox', { name: 'Schnellfilter' }), 'A')
    await user.click(screen.getByRole('button', { name: 'Seit Jahresbeginn' }))
    await user.click(screen.getByRole('button', { name: 'Filter zurücksetzen' }))

    expect(filters.onQuickFilterChange).toHaveBeenCalledWith('A')
    expect(filters.onFilterYearToDate).toHaveBeenCalledOnce()
    expect(filters.onResetFilters).toHaveBeenCalledOnce()
  })

  it('commits each date bound to its own filter', async () => {
    const { user, filters } = renderControls()

    await user.type(screen.getByRole('textbox', { name: 'Von' }), '01.02.2026')
    await user.tab()
    await user.type(screen.getByRole('textbox', { name: 'Bis' }), '28.02.2026')
    await user.tab()

    expect(filters.onFromFilterChange).toHaveBeenLastCalledWith('2026-02-01')
    expect(filters.onToFilterChange).toHaveBeenLastCalledWith('2026-02-28')
  })

  it.each(['Von', 'Bis'])(
    'blocks a new view while %s is invalid, also after collapsing',
    async (bound) => {
      const { user, toggle } = renderControls()
      const create = () => screen.getByRole('button', { name: 'Neu' })
      expect(create()).toBeEnabled()

      await user.type(screen.getByRole('textbox', { name: bound }), '31.02.2026')
      await user.tab()

      expect(await screen.findByText('Bitte ein gültiges Datum eingeben.')).toBeInTheDocument()
      expect(create()).toBeDisabled()

      await user.click(toggle())
      await waitFor(() => expect(toggle()).toHaveAttribute('aria-expanded', 'false'))
      await user.click(toggle())

      expect(create()).toBeDisabled()
    },
  )
})
