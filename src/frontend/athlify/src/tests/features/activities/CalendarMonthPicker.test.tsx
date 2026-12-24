import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CalendarMonthPicker } from '../../../features/activities/calendar/CalendarMonthPicker'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'

describe('CalendarMonthPicker', () => {
  it('anchors the opened picker to the month heading', async () => {
    const user = userEvent.setup()
    render(
      <ChakraProviderAthlify>
        <CalendarMonthPicker
          label="November 2026"
          current={new Date(2026, 10, 1)}
          onPick={() => {}}
        />
      </ChakraProviderAthlify>,
    )
    await user.click(screen.getByRole('button', { name: 'Monat wählen, November 2026' }))
    const positioner = document.querySelector('[data-scope="date-picker"][data-part="positioner"]')
    expect(positioner).not.toBeNull()
    expect(document.querySelector('[data-scope="date-picker"][data-part="control"]')).not.toBeNull()
  })
})
