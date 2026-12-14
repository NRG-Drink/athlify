import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, vi } from 'vitest'

export async function chooseAdd(user: UserEvent, item: string) {
  const [button] = await screen.findAllByRole('button', { name: item })
  await user.click(button)
}

export async function chooseAction(user: UserEvent, name: string, action: string) {
  await user.click(await screen.findByRole('button', { name: `Aktionen für «${name}»` }))
  await user.click(await screen.findByRole('menuitem', { name: action }))
}

/** Opens a bike or gadget from its card or tile, found by the name it starts with. */
export async function openEquipment(user: UserEvent, name: string) {
  const card = () =>
    screen
      .getAllByRole('button', { name: new RegExp(`^${name}`) })
      .find((button) => button.hasAttribute('data-equipment-id'))
  await vi.waitFor(() => expect(card()).toBeDefined())
  await user.click(card()!)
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
