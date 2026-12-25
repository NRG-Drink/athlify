import { screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { paths } from '../../navigation/paths'
import { primaryNav } from '../utils/primaryNav'
import { renderRoute } from '../utils/renderRoute'

describe('AppLayout', () => {
  test('primary navigation lists the five areas in order', async () => {
    renderRoute(paths.dashboard)
    await screen.findByRole('heading', { level: 1 })
    const links = within(primaryNav()).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual([
      'Dashboard',
      'Aktivitäten',
      'Garage',
      'Body-Stats',
      'Events',
    ])
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      paths.dashboard,
      paths.activities,
      paths.garage,
      paths.bodyStats,
      paths.events,
    ])
  })

  test('marks only the current area as active', async () => {
    renderRoute(paths.garage)
    await screen.findByRole('heading', { level: 1, name: 'Garage' })
    const nav = within(primaryNav())
    expect(nav.getByRole('link', { name: 'Garage' })).toHaveAttribute('aria-current', 'page')
    for (const name of ['Dashboard', 'Aktivitäten', 'Body-Stats', 'Events']) {
      expect(nav.getByRole('link', { name })).not.toHaveAttribute('aria-current')
    }
  })

  test('clicking a nav link navigates and updates heading and document title', async () => {
    const { router, user } = renderRoute(paths.dashboard)
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })
    await user.click(within(primaryNav()).getByRole('link', { name: 'Events' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.events)
    expect(document.title).toBe('Events · Athlify')
  })

  test('the header names the current page for narrow screens', async () => {
    renderRoute(paths.events)
    await screen.findByRole('heading', { level: 1, name: 'Events' })
    const banner = within(screen.getByRole('banner'))
    expect(banner.getByText('Events', { selector: 'p' })).toBeInTheDocument()
  })

  test('a page outside the navigation gets no page name in the header', async () => {
    renderRoute(paths.settings)
    await screen.findByRole('heading', { level: 1, name: 'Einstellungen' })
    const banner = within(screen.getByRole('banner'))
    expect(banner.queryByText('Einstellungen', { selector: 'p' })).not.toBeInTheDocument()
  })

  test('brand link is named only by its wordmark and leads to the Dashboard', async () => {
    renderRoute(paths.garage)
    await screen.findByRole('heading', { level: 1 })
    const brandLink = screen.getByRole('link', { name: 'Athlify' })
    expect(brandLink).toHaveAccessibleName('Athlify')
    expect(brandLink).toHaveAttribute('href', paths.dashboard)
  })

  test('skip link is the first focusable element and targets main', async () => {
    const { user } = renderRoute(paths.dashboard)
    await screen.findByRole('heading', { level: 1 })
    await user.tab()
    const skipLink = screen.getByRole('link', { name: 'Zum Inhalt springen' })
    expect(skipLink).toHaveFocus()
    expect(skipLink).toHaveAttribute('href', '#main-content')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
  })
})
