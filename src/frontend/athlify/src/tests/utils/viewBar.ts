import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect } from 'vitest'

/** The labels of the view bar's chips, German as in the tests. */
export type ChipLabel = 'Zeitraum' | 'Filter' | 'Darstellung'

/** Opens the chip with this label and returns its popover, or its sheet on a phone. */
export async function openChip(user: UserEvent, label: ChipLabel) {
  const chip = await screen.findByRole('button', {
    name: new RegExp(`^${label} (?!zurücksetzen)`),
  })
  await waitFor(() => expect(chip).toBeEnabled())
  await user.click(chip)
  return screen.findByRole('dialog', { name: label })
}

/** Closes the open popover or sheet with "Fertig" and waits until it is gone. */
export async function closeChip(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Fertig' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}

/** The segment of a view in the views line; a modified view's name ends with ", geändert". */
export async function findViewSegment(name: string) {
  const line = await screen.findByRole('group', { name: 'Ansichten' })
  return within(line).findByRole('button', { name: new RegExp(`^${escaped(name)}(, geändert)?$`) })
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Waits until the view is the chosen one. */
export async function expectChosenView(name: string) {
  const segment = await findViewSegment(name)
  await waitFor(() => expect(segment).toHaveAttribute('aria-pressed', 'true'))
}

/** Waits until the views are loaded and none of them is chosen. */
export async function expectNoChosenView() {
  const line = await screen.findByRole('group', { name: 'Ansichten' })
  await within(line).findAllByRole('button')
  await waitFor(() =>
    expect(within(line).queryByRole('button', { pressed: true })).not.toBeInTheDocument(),
  )
}

/** Shows a view by clicking it in the views line. */
export async function chooseView(user: UserEvent, name: string) {
  await user.click(await findViewSegment(name))
}

/** Opens the list of all views under the arrow of the views line. */
export async function openViewList(user: UserEvent) {
  const arrow = await screen.findByRole('button', { name: /alle Ansichten$|^Alle Ansichten$/ })
  await waitFor(() => expect(arrow).toBeEnabled())
  await user.click(arrow)
  return screen.findByRole('dialog', { name: 'Alle Ansichten' })
}

/** Clicks an entry or an action such as "Kopieren" in the view list. */
export async function clickInViewList(user: UserEvent, name: string) {
  const popover = await openViewList(user)
  const button = within(popover).getByRole('button', { name })
  await waitFor(() => expect(button).toBeEnabled())
  await user.click(button)
}

/** Stores the shown state as a new view. */
export async function createView(user: UserEvent, name: string) {
  const add = await screen.findByRole('button', { name: 'Neue Ansicht' })
  await waitFor(() => expect(add).toBeEnabled())
  await user.click(add)
  await user.type(screen.getByRole('textbox', { name: 'Name der Ansicht' }), `${name}{Enter}`)
  await findViewSegment(name)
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
