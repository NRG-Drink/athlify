import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DateCellEditor, DateTimeCellEditor } from '../../components/ag-grid/PickerCellEditors'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

type EditorProps = ComponentProps<typeof DateCellEditor<unknown>>

const editorProps = (value: string | null, onValueChange = vi.fn()) =>
  ({ value, onValueChange, label: 'Datum' }) as unknown as EditorProps

describe('DateCellEditor', () => {
  it('shows the stored date as DD.MM.YYYY and hands back YYYY-MM-DD', async () => {
    const onValueChange = vi.fn()
    render(
      <ChakraProviderAthlify>
        <DateCellEditor {...editorProps('2026-03-05', onValueChange)} />
      </ChakraProviderAthlify>,
    )

    const input = screen.getByRole('textbox', { name: 'Datum' })
    expect(input).toHaveValue('05.03.2026')
    await userEvent.clear(input)
    await userEvent.type(input, '12.04.2026')

    expect(onValueChange).toHaveBeenLastCalledWith('2026-04-12')
  })

  it('hands back text that is not a date so the cell edit can reject it', async () => {
    const onValueChange = vi.fn()
    render(
      <ChakraProviderAthlify>
        <DateCellEditor {...editorProps(null, onValueChange)} />
      </ChakraProviderAthlify>,
    )

    await userEvent.type(screen.getByRole('textbox', { name: 'Datum' }), '31.02.2026')

    expect(onValueChange).toHaveBeenLastCalledWith('31.02.2026')
  })
})

describe('DateTimeCellEditor', () => {
  it('shows the stored moment as date and time fields', () => {
    render(
      <ChakraProviderAthlify>
        <DateTimeCellEditor {...editorProps(new Date(2026, 2, 5, 18, 30).toISOString())} />
      </ChakraProviderAthlify>,
    )

    expect(screen.getByRole('textbox', { name: 'Datum' })).toHaveValue('05.03.2026')
    expect(screen.getByRole('textbox', { name: 'Zeit' })).toHaveValue('18:30')
  })

  it('has no visible label but keeps the accessible name of the group', () => {
    render(
      <ChakraProviderAthlify>
        <DateTimeCellEditor {...editorProps(new Date(2026, 2, 5, 18, 30).toISOString())} />
      </ChakraProviderAthlify>,
    )

    expect(screen.getByRole('group', { name: 'Datum' })).toBeInTheDocument()
    expect(document.querySelector('label')).toBeNull()
  })

  it('focuses and selects the date when it opens', () => {
    render(
      <ChakraProviderAthlify>
        <DateTimeCellEditor {...editorProps(new Date(2026, 2, 5, 18, 30).toISOString())} />
      </ChakraProviderAthlify>,
    )

    const input = screen.getByRole('textbox', { name: 'Datum', description: '' })
    expect(input).toHaveFocus()
    expect((input as HTMLInputElement).selectionEnd).toBe('05.03.2026'.length)
  })
})
