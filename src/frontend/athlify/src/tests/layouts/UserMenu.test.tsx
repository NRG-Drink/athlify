import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import type { AuthContextValue } from '../../auth/context'
import { helpSiteUrl } from '../../lib/helpSite'
import { paths } from '../../navigation/paths'
import { renderRoute } from '../utils/renderRoute'

async function openUserMenu(authOverrides: Partial<AuthContextValue> = {}) {
  const rendered = renderRoute(paths.dashboard, undefined, authOverrides)
  await screen.findByRole('heading', { level: 1 })
  const trigger = screen.getByRole('button', { name: 'Benutzermenü' })
  expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
  trigger.focus()
  await rendered.user.keyboard('{Enter}')
  const panel = await screen.findByRole('dialog', { name: 'Benutzermenü' })
  return { ...rendered, panel }
}

describe('UserMenu', () => {
  test('opens by keyboard and offers settings and color mode', async () => {
    const { panel } = await openUserMenu()
    const menu = within(panel)
    expect(menu.getByText('test')).toBeInTheDocument()
    expect(menu.getByRole('link', { name: 'Einstellungen' })).toHaveAttribute(
      'href',
      paths.settings,
    )
    expect(menu.queryByRole('combobox', { name: 'Sprache' })).not.toBeInTheDocument()
    expect(menu.getByRole('button', { name: 'Farbmodus wechseln' })).toBeInTheDocument()
  })

  test('opens the help site in a new tab', async () => {
    const { panel } = await openUserMenu()
    const help = within(panel).getByRole('link', { name: 'Hilfe' })
    expect(help).toHaveAttribute('href', helpSiteUrl)
    expect(help).toHaveAttribute('target', '_blank')
    expect(help).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('offers to install the application once the browser allows it', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined)
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt })
    const { panel, user } = await openUserMenu()
    const install = () => within(panel).queryByRole('button', { name: 'App installieren' })
    expect(install()).not.toBeInTheDocument()

    act(() => {
      window.dispatchEvent(offer)
    })
    expect(offer.defaultPrevented).toBe(true)
    await user.click(install()!)

    expect(prompt).toHaveBeenCalledOnce()
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Benutzermenü' })).not.toBeInTheDocument(),
    )
  })

  test('offers user management to administrators only', async () => {
    const { panel } = await openUserMenu({ hasRole: (role) => role === 'Admin' })
    expect(within(panel).getByRole('link', { name: 'Benutzerverwaltung' })).toHaveAttribute(
      'href',
      paths.adminUsers,
    )
  })

  test('hides user management from regular users', async () => {
    const { panel } = await openUserMenu({ hasRole: (role) => role === 'User' })
    expect(within(panel).getByRole('link', { name: 'Einstellungen' })).toBeInTheDocument()
    expect(
      within(panel).queryByRole('link', { name: 'Benutzerverwaltung' }),
    ).not.toBeInTheDocument()
  })

  test('settings link navigates and closes the menu', async () => {
    const { panel, router, user } = await openUserMenu()
    await user.click(within(panel).getByRole('link', { name: 'Einstellungen' }))
    expect(router.state.location.pathname).toBe(paths.settings)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Einstellungen' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Benutzermenü' })).not.toBeInTheDocument(),
    )
  })

  test('signs out from the bottom of the menu and closes it', async () => {
    const logout = vi.fn().mockResolvedValue(undefined)
    const { panel, user } = await openUserMenu({ logout })

    await user.click(within(panel).getByRole('button', { name: 'Abmelden' }))

    expect(logout).toHaveBeenCalledOnce()
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Benutzermenü' })).not.toBeInTheDocument(),
    )
  })

  test('shows an error when the server logout request fails', async () => {
    const logout = vi.fn().mockRejectedValue(new Error('Sign-out failed.'))
    const { panel, user } = await openUserMenu({ logout })

    await user.click(within(panel).getByRole('button', { name: 'Abmelden' }))

    expect(
      await screen.findByText(
        'Du wurdest auf diesem Gerät abgemeldet. Die Serversitzung könnte noch aktiv sein.',
      ),
    ).toBeInTheDocument()
  })
})
