import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'
import { DurationField } from '../../../features/activities/DurationField'

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial)
  return (
    <ChakraProviderAthlify>
      <DurationField label="Dauer" value={value} onChange={setValue} />
    </ChakraProviderAthlify>
  )
}

describe('DurationField', () => {
  it('converts typed whole and decimal hours to h:mm when left and keeps invalid text', async () => {
    const user = userEvent.setup()
    render(<Harness initial="" />)
    const input = screen.getByRole('textbox', { name: 'Dauer' })

    await user.type(input, '1.50')
    await user.tab()
    expect(input).toHaveValue('1:30')

    await user.clear(input)
    await user.type(input, '3')
    await user.tab()
    expect(input).toHaveValue('3:00')

    await user.clear(input)
    await user.type(input, '2,25')
    await user.tab()
    expect(input).toHaveValue('2:15')

    await user.clear(input)
    await user.type(input, '1:75')
    await user.tab()
    expect(input).toHaveValue('1:75')
  })

  it('keeps typed hours above 23 when only the minutes are picked', async () => {
    const user = userEvent.setup()
    render(<Harness initial="30:00" />)

    await user.click(screen.getByRole('button', { name: 'Dauer wählen' }))
    const hours = await screen.findByRole('group', { name: 'Stunden' })
    expect(within(hours).queryByRole('button', { pressed: true })).toBeNull()
    await user.click(
      within(screen.getByRole('group', { name: 'Minuten' })).getByRole('button', { name: '45' }),
    )

    expect(screen.getByRole('textbox', { name: 'Dauer' })).toHaveValue('30:45')
  })
})
