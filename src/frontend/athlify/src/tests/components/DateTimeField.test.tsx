import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DateTimeField } from '../../components/DateTimeField'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

const renderField = (error?: string) =>
  render(
    <ChakraProviderAthlify>
      <DateTimeField label="Beginn" value="16.12.2026, 18:30" onChange={() => {}} error={error} />
    </ChakraProviderAthlify>,
  )

const dateAndTime = () => [
  screen.getByRole('textbox', { name: 'Datum' }),
  screen.getByRole('textbox', { name: 'Zeit' }),
]

describe('DateTimeField', () => {
  it('gives the date and the time field their own ids', () => {
    renderField()

    const [date, time] = dateAndTime()

    expect(date.id).not.toBe('')
    expect(time.id).not.toBe('')
    expect(time.id).not.toBe(date.id)
  })

  it('marks both fields invalid and describes them with the error', () => {
    renderField('Bitte ein Datum eingeben.')

    for (const field of dateAndTime()) {
      expect(field).toHaveAttribute('aria-invalid', 'true')
      expect(field).toHaveAccessibleDescription('Bitte ein Datum eingeben.')
    }
  })
})
