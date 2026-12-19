import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** The labels of the view bar's chips, German as in the tests. */
export type ChipLabel = 'Ansicht' | 'Preset' | 'Zeitraum' | 'Filter' | 'Darstellung'

/** Opens the chip with this label and returns its popover, or its sheet on a phone. */
export async function openChip(user: UserEvent, label: ChipLabel) {
  await user.click(await screen.findByRole('button', { name: new RegExp(`^${label} `) }))
  return screen.findByRole(
    'dialog',
    label === 'Ansicht' || label === 'Preset' ? {} : { name: label },
  )
}

/** Closes the open popover or sheet with "Fertig". */
export async function closeChip(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Fertig' }))
}
