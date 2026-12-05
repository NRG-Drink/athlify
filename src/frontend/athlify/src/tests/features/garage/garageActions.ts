import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

export async function chooseAdd(user: UserEvent, item: string) {
  await user.click(await screen.findByRole('button', { name: 'Hinzufügen' }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
}

export async function chooseAction(user: UserEvent, name: string, action: string) {
  await user.click(await screen.findByRole('button', { name: `Aktionen für «${name}»` }))
  await user.click(await screen.findByRole('menuitem', { name: action }))
}
