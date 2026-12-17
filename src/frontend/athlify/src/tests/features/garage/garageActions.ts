import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

export async function chooseAdd(user: UserEvent, item: string) {
  const [button] = await screen.findAllByRole('button', { name: item })
  await user.click(button)
}

export async function chooseAction(user: UserEvent, name: string, action: string) {
  await user.click(await screen.findByRole('button', { name: `Aktionen für «${name}»` }))
  await user.click(await screen.findByRole('menuitem', { name: action }))
}

/** Opens the showroom of a bike or gadget through its image. */
export async function openShowroom(user: UserEvent, name: string) {
  await user.click(await screen.findByRole('button', { name: `Ansehen: ${name}` }))
  await screen.findByRole('heading', { level: 3, name })
}

/** Opens the edit dialog of a bike or gadget from the data of its card or tile. */
export async function openEquipment(user: UserEvent, name: string) {
  await user.click(await screen.findByRole('button', { name: new RegExp(`^${name}.*Bearbeiten$`) }))
  return within(await screen.findByRole('dialog'))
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
