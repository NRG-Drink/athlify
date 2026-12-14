import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

export async function chooseAdd(user: UserEvent, item: string) {
  await user.click(await screen.findByRole('button', { name: 'Hinzufügen' }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
}

export async function chooseAction(user: UserEvent, name: string, action: string) {
  await user.click(await screen.findByRole('button', { name: `Aktionen für «${name}»` }))
  await user.click(await screen.findByRole('menuitem', { name: action }))
}

/** Toggles entries of a multiple entity picker field and closes it again. */
export async function toggleInPicker(
  user: UserEvent,
  dialog: ReturnType<typeof within>,
  label: string,
  names: readonly string[],
) {
  await user.click(dialog.getByRole('button', { name: new RegExp(`^${label}`) }))
  for (const name of names) {
    await user.click(await dialog.findByRole('option', { name }))
  }
  await user.keyboard('{Escape}')
}

/** Picks one entry in a single entity picker field, which closes on the pick. */
export async function pickInField(
  user: UserEvent,
  dialog: ReturnType<typeof within>,
  label: string,
  name: string,
) {
  await user.click(dialog.getByRole('button', { name: new RegExp(`^${label}`) }))
  await user.click(await dialog.findByRole('option', { name }))
}
