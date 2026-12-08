import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { TypeCellEditor } from '../../components/ag-grid/TypeCellEditor'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

type Props = ComponentProps<typeof TypeCellEditor>

function renderEditor() {
  const onValueChange = vi.fn()
  const onCreateType = vi.fn((_name: string, onCreated: (id: string) => void) =>
    onCreated('type-new'),
  )
  const props = {
    value: 'type-road',
    onValueChange,
    label: 'Typ',
    newLabel: 'Neuer Typ',
    options: [{ id: 'type-road', label: 'Strasse' }],
    onCreateType,
    isCreatingType: false,
  } as unknown as Props
  render(
    <MemoryRouter>
      <ChakraProviderAthlify>
        <TypeCellEditor {...props} />
      </ChakraProviderAthlify>
    </MemoryRouter>,
  )
  return { onValueChange, onCreateType, user: userEvent.setup() }
}

describe('TypeCellEditor', () => {
  it('can take the type away', async () => {
    const { user, onValueChange } = renderEditor()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Typ' }), '')

    expect(onValueChange).toHaveBeenLastCalledWith('')
  })

  it('creates a type by name and selects it', async () => {
    const { user, onValueChange, onCreateType } = renderEditor()
    await user.click(screen.getByRole('button', { name: 'Neuer Typ' }))

    await user.type(await screen.findByRole('textbox', { name: 'Name des Typs' }), ' Bahn {Enter}')

    expect(onCreateType).toHaveBeenCalledExactlyOnceWith('Bahn', expect.any(Function))
    expect(onValueChange).toHaveBeenLastCalledWith('type-new')
  })

  it('links to the management page in a new tab', () => {
    renderEditor()

    const link = screen.getByRole('link', { name: 'Tags und Typen verwalten' })

    expect(link).toHaveAttribute('href', '/settings/tags-and-types')
    expect(link).toHaveAttribute('target', '_blank')
  })
})
