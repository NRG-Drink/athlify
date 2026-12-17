import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ColDef } from 'ag-grid-community'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import {
  MultiEntityPickerCellEditor,
  SingleEntityPickerCellEditor,
} from '../../components/ag-grid/entity-picker/EntityPickerCellEditors'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { mockGridViewport } from '../utils/gridViewport'

interface Row {
  id: string
  bike: string
  tags: string[]
  note: string
}

const bikes = [
  { id: 'b1', label: 'Canyon Grail' },
  { id: 'b2', label: 'Trek Domane' },
]
const tags = [
  { id: 't1', label: 'Intervall' },
  { id: 't2', label: 'Lange Runde' },
  { id: 't3', label: 'Pendeln' },
]

beforeEach(() => mockGridViewport())

function renderGrid({ onCreate = vi.fn() } = {}) {
  const changed = vi.fn()
  const columns: ColDef<Row>[] = [
    {
      field: 'bike',
      editable: true,
      singleClickEdit: true,
      cellEditor: SingleEntityPickerCellEditor,
      cellEditorPopup: true,
      cellEditorParams: { options: bikes, label: 'Fahrrad' },
    },
    {
      field: 'tags',
      editable: true,
      cellEditor: MultiEntityPickerCellEditor,
      cellEditorPopup: true,
      cellEditorParams: {
        options: tags,
        label: 'Tags',
        onCreate,
        footer: <ManageTagsAndTypesLink />,
      },
      valueFormatter: ({ value }) => (value as string[]).join(','),
    },
    { field: 'note', editable: true },
  ]
  render(
    <ChakraProviderAthlify>
      <MemoryRouter>
        <AgGridTable<Row>
          ariaLabel="Probe"
          height="20rem"
          rowData={[{ id: '1', bike: 'b1', tags: ['t3'], note: 'Notiz' }]}
          columnDefs={columns}
          getRowId={({ data }) => data.id}
          suppressColumnVirtualisation
          onCellValueChanged={({ colDef, newValue }) => changed(colDef.field, newValue)}
        />
      </MemoryRouter>
    </ChakraProviderAthlify>,
  )
  return changed
}

const cell = async (colId: string) =>
  waitFor(() => {
    const element = document.querySelector<HTMLElement>(`[row-id="1"] [col-id="${colId}"]`)
    expect(element).not.toBeNull()
    return element as HTMLElement
  })

const optionNames = () => screen.getAllByRole('option').map((option) => option.textContent)

async function open(colId: 'bike' | 'tags') {
  const user = userEvent.setup()
  const target = await cell(colId)
  if (colId === 'bike') await user.click(target)
  else {
    await user.click(target)
    await user.keyboard('{Enter}')
  }
  const search = await screen.findByRole('combobox', { name: colId === 'bike' ? 'Fahrrad' : 'Tags' })
  await waitFor(() => expect(search).toHaveFocus())
  return { user, target, search }
}

describe('single entity picker', () => {
  it('opens on one click, filters and confirms with Enter, moving to the next cell', async () => {
    const changed = renderGrid()
    const { user } = await open('bike')
    expect(optionNames()).toEqual(['Keine Auswahl', 'Canyon Grail', 'Trek Domane'])
    expect(screen.getByRole('option', { name: 'Canyon Grail' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await user.keyboard('trek')
    expect(optionNames()).toEqual(['Trek Domane'])
    await user.keyboard('{Enter}')

    expect(changed).toHaveBeenCalledWith('bike', 'b2')
    expect(await screen.findByRole('combobox', { name: 'Tags' })).toHaveFocus()
  })

  it('keeps the value when Tab leaves it untouched', async () => {
    const changed = renderGrid()
    const { user } = await open('bike')
    await user.keyboard('{Tab}')

    expect(await screen.findByRole('combobox', { name: 'Tags' })).toHaveFocus()
    expect(changed).not.toHaveBeenCalled()
  })

  it('clears the value with the none row', async () => {
    const changed = renderGrid()
    const { user } = await open('bike')
    await user.keyboard('{ArrowUp}{Tab}')

    expect(changed).toHaveBeenCalledWith('bike', '')
  })

  it('selects with a click, closes and returns the focus to the cell', async () => {
    const changed = renderGrid()
    const { user, target } = await open('bike')
    await user.click(screen.getByRole('option', { name: 'Trek Domane' }))

    expect(changed).toHaveBeenCalledWith('bike', 'b2')
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(target).toHaveFocus()
  })

  it('cancels with Escape and returns the focus to the cell', async () => {
    const changed = renderGrid()
    const { user, target } = await open('bike')
    await user.keyboard('{ArrowDown}{Escape}')

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(changed).not.toHaveBeenCalled()
    expect(target).toHaveFocus()
  })

  it('searches for the character that started the edit', async () => {
    renderGrid()
    const user = userEvent.setup()
    const target = await cell('bike')
    target.focus()
    await user.click(await cell('note'))
    await user.keyboard('{Shift>}{Tab}{Tab}{/Shift}')
    await waitFor(() => expect(target).toHaveFocus())
    await user.keyboard('t')
    await user.keyboard('rek')

    expect(await screen.findByRole('combobox', { name: 'Fahrrad' })).toHaveValue('trek')
  })
})

describe('multi entity picker', () => {
  it('lists the selected entries first and toggles with Space', async () => {
    const changed = renderGrid()
    const { user } = await open('tags')
    expect(optionNames()).toEqual(['Pendeln', 'Intervall', 'Lange Runde'])

    await user.keyboard('{ArrowDown} ')
    expect(screen.getByRole('option', { name: 'Intervall' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(optionNames()).toEqual(['Pendeln', 'Intervall', 'Lange Runde'])
    await user.keyboard('{Enter}')

    expect(changed).toHaveBeenCalledWith('tags', ['t3', 't1'])
    expect(await screen.findByDisplayValue('Notiz')).toHaveFocus()
  })

  it('types a space into the search and toggles after an arrow key', async () => {
    const changed = renderGrid()
    const { user, search } = await open('tags')
    await user.keyboard('lange ')
    expect(search).toHaveValue('lange ')

    await user.keyboard('{ArrowUp} {Tab}')
    expect(changed).toHaveBeenCalledWith('tags', ['t3', 't2'])
  })

  it('toggles the only match after an arrow key, also with a footer below', async () => {
    const changed = renderGrid()
    const { user, search } = await open('tags')
    await user.keyboard('intervall{ArrowDown}')
    expect(search).toHaveFocus()
    await user.keyboard(' {Enter}')

    expect(changed).toHaveBeenCalledWith('tags', ['t3', 't1'])
  })

  it('sends no change when the selection ends up as it was', async () => {
    const changed = renderGrid()
    const { user } = await open('tags')
    await user.keyboard('  {Enter}')

    expect(await screen.findByDisplayValue('Notiz')).toHaveFocus()
    expect(changed).not.toHaveBeenCalled()
  })

  it('cancels with Escape', async () => {
    const changed = renderGrid()
    const { user, target } = await open('tags')
    await user.keyboard(' {Escape}')

    await waitFor(() => expect(target).toHaveFocus())
    expect(changed).not.toHaveBeenCalled()
  })

  it('creates a missing entry, selects it and stays open', async () => {
    const onCreate = vi.fn((_name: string, onCreated: (id: string) => void) => onCreated('t4'))
    const changed = renderGrid({ onCreate })
    const { user, search } = await open('tags')
    await user.keyboard('Winter{Enter}')

    expect(onCreate).toHaveBeenCalledWith('Winter', expect.any(Function))
    expect(search).toHaveValue('')
    expect(screen.getByRole('option', { name: 'Winter' })).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Enter}')
    expect(changed).toHaveBeenCalledWith('tags', ['t3', 't4'])
  })

  it('offers no new entry for a name that exists', async () => {
    renderGrid()
    const { user } = await open('tags')
    await user.keyboard('PENDELN')

    expect(optionNames()).toEqual(['Pendeln'])
  })

  it('reaches the management link with the arrows and does not trap the focus', async () => {
    renderGrid()
    const { user, search } = await open('tags')
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    const link = within(document.body).getByRole('link', { name: 'Tags und Typen verwalten' })
    expect(link).toHaveFocus()

    await user.keyboard('{ArrowUp}')
    expect(search).toHaveFocus()
    await user.keyboard('{ArrowDown}{Tab}')
    expect(await screen.findByDisplayValue('Notiz')).toHaveFocus()
  })
})
