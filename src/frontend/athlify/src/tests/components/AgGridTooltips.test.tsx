import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ColDef } from 'ag-grid-community'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import { TableTooltip } from '../../components/ag-grid/TableTooltip'
import { withHeaderHints } from '../../components/ag-grid/tooltipColumns'
import { TruncatedCell } from '../../components/ag-grid/TruncatedCell'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { expectNoTooltip } from '../utils/tooltip'
import { mockGridViewport } from '../utils/gridViewport'

interface Row {
  id: string
  name: string
  note: string
}

const rows: Row[] = [{ id: '1', name: 'Anna', note: 'Eine sehr lange Notiz zur Fahrt am See' }]

const columns: ColDef<Row>[] = [
  { field: 'note', headerName: 'Notiz', width: 120, cellRenderer: TruncatedCell },
  { colId: 'actions', width: 80, cellRenderer: ActionCell },
  { field: 'name', headerName: 'Name' },
]

function ActionCell() {
  return (
    <TableTooltip content="Zeile löschen">
      <button type="button" aria-label="Zeile löschen">
        x
      </button>
    </TableTooltip>
  )
}

function renderGrid() {
  return render(
    <ChakraProviderAthlify>
      <AgGridTable<Row>
        ariaLabel="Probe"
        height="30rem"
        headerHeight={48}
        rowData={rows}
        columnDefs={withHeaderHints(columns, (columnId) =>
          columnId === 'note' ? 'Notiz zur Fahrt.' : undefined,
        )}
        getRowId={({ data }) => data.id}
      />
    </ChakraProviderAthlify>,
  )
}

function clip(isClipped: boolean) {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(isClipped ? 300 : 50)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
}

beforeEach(() => mockGridViewport())
afterEach(() => vi.restoreAllMocks())

describe('data table tooltips', () => {
  it('explains a header on hover', async () => {
    const user = userEvent.setup()
    renderGrid()

    await user.hover(await screen.findByText('Notiz', { selector: 'span' }))

    expect(await screen.findByText('Notiz zur Fahrt.')).toBeInTheDocument()
  })

  it('explains a header on keyboard focus', async () => {
    renderGrid()

    const label = await screen.findByText('Notiz', { selector: 'span' })
    expect(label).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(document.body, { key: 'Tab' })
    act(() => label.focus())

    expect(await screen.findByText('Notiz zur Fahrt.')).toBeInTheDocument()
  })

  it('leaves a header without a hint plain', async () => {
    renderGrid()

    const header = await screen.findByRole('columnheader', { name: 'Name' })
    expect(within(header).queryByText('Name')?.getAttribute('tabindex')).toBeNull()
  })

  it('shows the full text of a clipped cell in a tooltip', async () => {
    clip(true)
    const user = userEvent.setup()
    renderGrid()

    const cell = await screen.findByText(rows[0].note)
    expect(cell).toHaveAttribute('tabindex', '0')
    await user.hover(cell)

    await waitFor(() => expect(screen.getAllByText(rows[0].note)).toHaveLength(2))
  })

  it('adds no tooltip to a cell whose text fits', async () => {
    clip(false)
    const user = userEvent.setup()
    renderGrid()

    const cell = await screen.findByText(rows[0].note)
    expect(cell).not.toHaveAttribute('tabindex')
    await user.hover(cell)

    await expectNoTooltip()
  })

  it('names an icon action in a tooltip', async () => {
    const user = userEvent.setup()
    renderGrid()

    const button = await screen.findByRole('button', { name: 'Zeile löschen' })
    await user.hover(button)

    expect(await screen.findAllByText('Zeile löschen')).not.toHaveLength(0)
    expect(document.querySelector('[data-scope="tooltip"][data-part="content"]')).toHaveTextContent(
      'Zeile löschen',
    )
  })

  it('opens a tooltip on a long press with a finger', async () => {
    renderGrid()

    const label = await screen.findByText('Notiz', { selector: 'span' })
    fireEvent.pointerDown(label, { pointerType: 'touch' })

    expect(await screen.findByText('Notiz zur Fahrt.')).toBeInTheDocument()
  })

  it('does not open a tooltip when the finger lifts early', async () => {
    renderGrid()

    const label = await screen.findByText('Notiz', { selector: 'span' })
    fireEvent.pointerDown(label, { pointerType: 'touch' })
    fireEvent.pointerUp(label, { pointerType: 'touch' })

    await expectNoTooltip()
  })
})
