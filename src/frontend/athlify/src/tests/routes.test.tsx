import { screen, within } from '@testing-library/react'
import type { RouteObject } from 'react-router-dom'
import { describe, expect, test, vi } from 'vitest'
import { paths } from '../navigation/paths'
import { routes } from '../routes'
import { renderRoute } from './utils/renderRoute'

function primaryNav() {
  return screen.getByRole('navigation', { name: 'Hauptnavigation' })
}

describe('routes', () => {
  test('redirects / to the Dashboard', async () => {
    const { router } = renderRoute('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.dashboard)
  })

  test('renders the Garage page at /garage', async () => {
    renderRoute(paths.garage)
    expect(await screen.findByRole('heading', { level: 1, name: 'Garage' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Fahrräder' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Wartung' })).toBeInTheDocument()
    expect(await screen.findByText('Noch keine Fahrräder')).toBeInTheDocument()
  })

  test('renders the Dashboard at /dashboard', async () => {
    renderRoute(paths.dashboard)
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 2, name: 'Diagramm' })).toBeInTheDocument()
  })

  test('renders the Events page at /events', async () => {
    renderRoute(paths.events)
    expect(await screen.findByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument()
    expect(await screen.findByRole('grid')).toBeInTheDocument()
  })

  test('unknown URL shows Not Found inside the layout without an active nav item', async () => {
    renderRoute('/does-not-exist')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Seite nicht gefunden' }),
    ).toBeInTheDocument()
    const links = within(primaryNav()).getAllByRole('link')
    links.forEach((link) => expect(link).not.toHaveAttribute('aria-current'))
    expect(screen.getByRole('link', { name: 'Zurück zum Dashboard' })).toHaveAttribute(
      'href',
      paths.dashboard,
    )
  })

  test('a crashing route shows an error inside the layout', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Boom = () => {
      throw new Error('boom')
    }
    const layout = routes.find((route) => route.children) as Omit<RouteObject, 'index'>
    const routesWithCrash: RouteObject[] = [
      { ...layout, children: [{ path: '/boom', element: <Boom /> }, ...(layout.children ?? [])] },
    ]
    renderRoute('/boom', routesWithCrash)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Diese Seite konnte nicht angezeigt werden',
    )
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeInTheDocument()
    expect(primaryNav()).toBeInTheDocument()
  })
})
