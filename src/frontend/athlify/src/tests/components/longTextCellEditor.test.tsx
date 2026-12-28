import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import { longTextColDef } from '../../components/ag-grid/longTextColDef'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { mockGridViewport } from '../utils/gridViewport'

interface Row {
  id: string
  note: string
  place: string
}

const longNote = 'Lange Ausfahrt. '.repeat(20)

beforeEach(() => mockGridViewport())

async function openEditor() {
  const changed = vi.fn()
  render(
    <ChakraProviderAthlify>
      <AgGridTable<Row>
        ariaLabel="Probe"
        height="20rem"
        rowData={[{ id: '1', note: longNote, place: 'Furka' }]}
        columnDefs={[
          { field: 'note', editable: true, ...longTextColDef },
          { field: 'place', editable: true },
        ]}
        getRowId={({ data }) => data.id}
        suppressColumnVirtualisation
        onCellValueChanged={({ newValue }) => changed(newValue)}
      />
    </ChakraProviderAthlify>,
  )
  const user = userEvent.setup()
  const cell = await waitFor(() => {
    const element = document.querySelector<HTMLElement>('[row-id="1"] [col-id="note"]')
    expect(element).not.toBeNull()
    return element as HTMLElement
  })
  await user.dblClick(cell)
  const textarea = await waitFor(() => {
    const element = document.querySelector<HTMLTextAreaElement>('.ag-large-text textarea')
    expect(element).not.toBeNull()
    return element as HTMLTextAreaElement
  })
  return { changed, textarea, user }
}

const editorIsClosed = () =>
  waitFor(() => expect(document.querySelector('.ag-large-text')).toBeNull())

describe('long text cell editor', () => {
  it('takes a text of the length the backend accepts', async () => {
    const { textarea } = await openEditor()

    expect(textarea).toHaveValue(longNote)
    expect(textarea).toHaveAttribute('maxlength', '2000')
  })

  it('starts a new line with Shift+Enter and confirms with Enter, moving to the next cell', async () => {
    const { changed, textarea, user } = await openEditor()

    await user.clear(textarea)
    await user.type(textarea, 'Pass{Shift>}{Enter}{/Shift}Abfahrt')
    expect(textarea).toHaveValue('Pass\nAbfahrt')
    await user.keyboard('{Enter}')

    await editorIsClosed()
    expect(changed).toHaveBeenCalledExactlyOnceWith('Pass\nAbfahrt')
    expect(await screen.findByDisplayValue('Furka')).toHaveFocus()
  })

  it('confirms with Tab and moves to the next cell', async () => {
    const { changed, textarea, user } = await openEditor()

    await user.clear(textarea)
    await user.type(textarea, 'Kurz')
    await user.tab()

    await editorIsClosed()
    expect(changed).toHaveBeenCalledExactlyOnceWith('Kurz')
    expect(await screen.findByDisplayValue('Furka')).toHaveFocus()
  })

  it('cancels with Escape', async () => {
    const { changed, textarea, user } = await openEditor()

    await user.type(textarea, 'verworfen')
    await user.keyboard('{Escape}')

    await editorIsClosed()
    expect(changed).not.toHaveBeenCalled()
  })
})
