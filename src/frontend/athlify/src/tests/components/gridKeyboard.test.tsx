import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ColDef } from 'ag-grid-community'
import { useMemo, useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import { DateTimeCellEditor } from '../../components/ag-grid/PickerCellEditors'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { mockGridViewport } from '../utils/gridViewport'

interface Row {
  id: string
  name: string
  note: string
  moment: string
}

const rows: Row[] = [
  { id: '1', name: 'Anna', note: 'erste', moment: new Date(2026, 2, 5, 18, 30).toISOString() },
  { id: '2', name: 'Ben', note: 'zweite', moment: new Date(2026, 2, 6, 7, 5).toISOString() },
]

const columns: ColDef<Row>[] = [
  { field: 'id', headerName: 'Id', editable: false },
  { field: 'name', headerName: 'Name', editable: true },
  {
    field: 'moment',
    headerName: 'Zeitpunkt',
    editable: true,
    cellEditor: DateTimeCellEditor,
    cellEditorParams: { label: 'Zeitpunkt' },
    cellEditorPopup: true,
  },
  { field: 'note', headerName: 'Notiz', editable: true },
]

beforeEach(() => mockGridViewport())

function renderGrid(onCellValueChanged = vi.fn()) {
  render(
    <ChakraProviderAthlify>
      <AgGridTable<Row>
        ariaLabel="Probe"
        height="20rem"
        rowData={rows.map((row) => ({ ...row }))}
        columnDefs={columns}
        getRowId={({ data }) => data.id}
        suppressColumnVirtualisation
        onCellValueChanged={onCellValueChanged}
      />
    </ChakraProviderAthlify>,
  )
  return onCellValueChanged
}

const cell = async (rowId: string, colId: string) =>
  waitFor(() => {
    const element = document.querySelector<HTMLElement>(
      `[row-id="${rowId}"] [col-id="${colId}"]`,
    )
    expect(element).not.toBeNull()
    return element as HTMLElement
  })

describe('grid keyboard model', () => {
  it('confirms with Enter and moves to the next editable cell, skipping read-only cells', async () => {
    const user = userEvent.setup()
    const onCellValueChanged = renderGrid()
    const name = await cell('1', 'name')

    await user.click(name)
    await user.keyboard('{Enter}')
    const input = await screen.findByDisplayValue('Anna')
    await user.clear(input)
    await user.type(input, 'Anja{Enter}')

    expect(onCellValueChanged).toHaveBeenCalledWith(
      expect.objectContaining({ newValue: 'Anja', oldValue: 'Anna' }),
    )
    expect(await screen.findByRole('textbox', { name: 'Datum' })).toHaveFocus()
  })

  it('confirms with Enter on the last editable cell of the last row without trapping the focus', async () => {
    const user = userEvent.setup()
    const onCellValueChanged = renderGrid()
    const note = await cell('2', 'note')
    await user.click(note)
    await user.keyboard('{Enter}')
    const input = await screen.findByDisplayValue('zweite')
    await user.clear(input)
    await user.type(input, 'letzte{Enter}')

    expect(onCellValueChanged).toHaveBeenCalledWith(
      expect.objectContaining({ newValue: 'letzte', oldValue: 'zweite' }),
    )
    await waitFor(() => expect(screen.queryByDisplayValue('letzte')).not.toBeInTheDocument())
  })

  it('moves back with Shift+Tab and forward with Tab while editing', async () => {
    const user = userEvent.setup()
    renderGrid()
    await user.click(await cell('1', 'name'))
    await user.keyboard('{Enter}')
    await screen.findByDisplayValue('Anna')

    await user.keyboard('{Tab}')
    expect(await screen.findByRole('textbox', { name: 'Datum' })).toHaveFocus()

    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(await screen.findByDisplayValue('Anna')).toHaveFocus()
  })

  it('cancels with Escape and puts the focus back on the cell', async () => {
    const user = userEvent.setup()
    const onCellValueChanged = renderGrid()
    const name = await cell('1', 'name')
    await user.click(name)
    await user.keyboard('{Enter}')
    const input = await screen.findByDisplayValue('Anna')
    await user.clear(input)
    await user.type(input, 'Anja{Escape}')

    expect(onCellValueChanged).not.toHaveBeenCalled()
    await waitFor(() => expect(name).toHaveFocus())
    expect(name).toHaveTextContent('Anna')
  })

  it('tabs from the date to the time inside the editor before it moves to the next cell', async () => {
    const user = userEvent.setup()
    renderGrid()
    await user.click(await cell('1', 'moment'))
    await user.keyboard('{Enter}')
    const date = await screen.findByRole('textbox', { name: 'Datum' })
    expect(date).toHaveFocus()

    await user.tab()
    await user.tab()
    expect(screen.getByRole('textbox', { name: 'Zeit' })).toHaveFocus()

    await user.tab()
    await user.tab()
    expect(await screen.findByDisplayValue('erste')).toHaveFocus()

    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(await screen.findByRole('textbox', { name: 'Zeit' })).toBeInTheDocument()
  })

  const actionColumns: ColDef<Row>[] = [
    {
      colId: 'actions',
      cellRenderer: () => (
        <>
          <button aria-label="Anheften">a</button>
          <button aria-label="Löschen">l</button>
        </>
      ),
    },
    { field: 'name', editable: true },
  ]

  it('enters the controls of a cell with Enter, tabs between them and leaves with Escape', async () => {
    const user = userEvent.setup()
    render(
      <ChakraProviderAthlify>
        <AgGridTable<Row>
          ariaLabel="Probe"
          height="20rem"
          rowData={rows.map((row) => ({ ...row }))}
          getRowId={({ data }) => data.id}
          suppressColumnVirtualisation
          columnDefs={actionColumns}
        />
      </ChakraProviderAthlify>,
    )
    const actions = await cell('1', 'actions')
    await user.click(actions)

    await user.tab()
    expect(await cell('1', 'name')).toHaveFocus()
    await user.tab({ shift: true })
    await waitFor(() => expect(actions).toHaveFocus())

    await user.keyboard('{Enter}')
    expect(screen.getAllByRole('button', { name: 'Anheften' })[0]).toHaveFocus()
    await user.tab()
    expect(screen.getAllByRole('button', { name: 'Löschen' })[0]).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(actions).toHaveFocus()

    await user.keyboard('{F2}')
    expect(screen.getAllByRole('button', { name: 'Anheften' })[0]).toHaveFocus()
    await user.tab()
    await user.tab()
    expect(await cell('1', 'name')).toHaveFocus()
  })

  it('keeps the focus on a control when the column definitions are rebuilt', async () => {
    const user = userEvent.setup()
    function Probe() {
      const [ticked, setTicked] = useState(false)
      const columnDefs = useMemo<ColDef<Row>[]>(
        () => [
          {
            colId: 'merge',
            cellRenderer: () => (
              <input
                type="checkbox"
                aria-label="Zusammenführen"
                checked={ticked}
                onChange={() => setTicked((value) => !value)}
              />
            ),
          },
          { field: 'name', editable: true },
        ],
        [ticked],
      )
      return (
        <AgGridTable<Row>
          ariaLabel="Probe"
          height="20rem"
          rowData={rows.map((row) => ({ ...row }))}
          getRowId={({ data }) => data.id}
          suppressColumnVirtualisation
          columnDefs={columnDefs}
        />
      )
    }
    render(
      <ChakraProviderAthlify>
        <Probe />
      </ChakraProviderAthlify>,
    )
    await cell('1', 'merge')

    const box = screen.getAllByRole('checkbox', { name: 'Zusammenführen' })[0]
    box.focus()
    await user.keyboard(' ')

    await waitFor(() =>
      expect(screen.getAllByRole('checkbox', { name: 'Zusammenführen' })[0]).toBeChecked(),
    )
    await waitFor(() =>
      expect(screen.getAllByRole('checkbox', { name: 'Zusammenführen' })[0]).toHaveFocus(),
    )
  })

  it('cancels a date and time edit with Escape and puts the focus back on the cell', async () => {
    const user = userEvent.setup()
    const onCellValueChanged = renderGrid()
    const moment = await cell('1', 'moment')
    await user.click(moment)
    await user.keyboard('{Enter}')
    const date = await screen.findByRole('textbox', { name: 'Datum' })
    expect(date).toHaveFocus()
    await user.clear(date)
    await user.type(date, '01.01.2027{Escape}')

    expect(onCellValueChanged).not.toHaveBeenCalled()
    await waitFor(() => expect(moment).toHaveFocus())
  })
})
