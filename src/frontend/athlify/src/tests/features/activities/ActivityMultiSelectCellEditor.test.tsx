import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'
import { ActivityMultiSelectCellEditor } from '../../../features/activities/ActivityMultiSelectCellEditor'

type Props = ComponentProps<typeof ActivityMultiSelectCellEditor>

function renderEditor(onCreateTag?: Props['onCreateTag']) {
  const onValueChange = vi.fn()
  const props = {
    value: ['tag-1'],
    onValueChange,
    label: 'Tags',
    options: [
      { id: 'tag-1', label: 'Gravel' },
      { id: 'tag-2', label: 'Winter' },
    ],
    onCreateTag,
  } as unknown as Props
  render(
    <MemoryRouter>
      <ChakraProviderAthlify>
        <ActivityMultiSelectCellEditor {...props} />
      </ChakraProviderAthlify>
    </MemoryRouter>,
  )
  return { onValueChange, user: userEvent.setup() }
}

const createTag = () =>
  vi.fn((_name: string, onCreated: (id: string) => void) => onCreated('tag-new'))

describe('ActivityMultiSelectCellEditor', () => {
  it('reports every selected option', async () => {
    const { user, onValueChange } = renderEditor()

    await user.selectOptions(screen.getByRole('listbox', { name: 'Tags' }), 'tag-2')

    expect(onValueChange).toHaveBeenLastCalledWith(['tag-1', 'tag-2'])
    expect(screen.queryByRole('button', { name: 'Neuer Tag' })).not.toBeInTheDocument()
  })

  it.each(['Enter', 'button'])('creates a trimmed tag by %s and selects it', async (way) => {
    const create = createTag()
    const { user, onValueChange } = renderEditor(create)
    await user.click(screen.getByRole('button', { name: 'Neuer Tag' }))
    const name = await screen.findByRole('textbox', { name: 'Name des Tags' })

    await user.type(name, '  Regen ')
    if (way === 'Enter') await user.keyboard('{Enter}')
    else await user.click(screen.getByRole('button', { name: 'Erstellen' }))

    expect(create).toHaveBeenCalledExactlyOnceWith('Regen', expect.any(Function))
    expect(onValueChange).toHaveBeenLastCalledWith(['tag-1', 'tag-new'])
  })

  it('creates nothing from a blank name', async () => {
    const create = createTag()
    const { user } = renderEditor(create)
    await user.click(screen.getByRole('button', { name: 'Neuer Tag' }))

    await user.type(await screen.findByRole('textbox', { name: 'Name des Tags' }), '   {Enter}')

    expect(screen.getByRole('button', { name: 'Erstellen' })).toBeDisabled()
    expect(create).not.toHaveBeenCalled()
  })
})
