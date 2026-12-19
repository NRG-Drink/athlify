import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect } from 'vitest'

/** The labels of the view bar's chips, German as in the tests. */
export type ChipLabel = 'Ansicht' | 'Preset' | 'Zeitraum' | 'Filter' | 'Darstellung'

/** Opens the chip with this label and returns its popover, or its sheet on a phone. */
export async function openChip(user: UserEvent, label: ChipLabel) {
  const chip = await screen.findByRole('button', { name: new RegExp(`^${label} `) })
  await waitFor(() => expect(chip).toBeEnabled())
  await user.click(chip)
  return screen.findByRole('dialog', { name: label })
}

/** Closes the open popover or sheet with "Fertig" and waits until it is gone. */
export async function closeChip(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Fertig' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}

/** Clicks a view or an action such as "Neu" in the view chip, which closes it. */
export async function clickInViewChip(user: UserEvent, name: string, label: ChipLabel = 'Ansicht') {
  const popover = await openChip(user, label)
  await user.click(within(popover).getByRole('button', { name }))
}

/** Ticks or unticks a column in the display chip and closes it again. */
export async function toggleColumn(user: UserEvent, name: string) {
  const popover = await openChip(user, 'Darstellung')
  await user.click(within(popover).getByRole('checkbox', { name }))
  await closeChip(user)
}

/** Replaces the text of the quick filter in the filter chip and closes it again. */
export async function typeQuickFilter(user: UserEvent, text: string) {
  const popover = await openChip(user, 'Filter')
  const field = within(popover).getByRole('textbox', { name: 'Schnellfilter' })
  await user.clear(field)
  await user.type(field, text)
  await closeChip(user)
}

/** Clicks a button in a chip's popover and closes it again. */
export async function clickInChip(user: UserEvent, label: ChipLabel, name: string) {
  const popover = await openChip(user, label)
  await user.click(within(popover).getByRole('button', { name }))
  await closeChip(user)
}
