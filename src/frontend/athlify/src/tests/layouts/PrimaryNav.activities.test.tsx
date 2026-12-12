import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ActivitiesViewToggle } from '../../features/activities/ActivitiesViewToggle'
import { NavLinks } from '../../layouts/PrimaryNav'
import { renderWithRelay } from '../utils/relay'

const noData = () => ({ data: {} })

function renderNav(path: string) {
  return renderWithRelay(<NavLinks dueCount={null} />, noData, { path, routePath: '*' })
}

const activitiesLink = () => screen.getByRole('link', { name: 'Aktivitäten' })

describe('activities entry of the navigation', () => {
  beforeEach(() => window.localStorage.clear())

  it('opens the table while no view was used', () => {
    renderNav('/dashboard')

    expect(activitiesLink()).toHaveAttribute('href', '/activities')
    expect(activitiesLink()).not.toHaveAttribute('aria-current')
  })

  it.each([
    ['calendar', '/activities/calendar'],
    ['table', '/activities'],
  ] as const)('opens the %s after that view was shown', (view, path) => {
    renderWithRelay(<ActivitiesViewToggle current={view} />, noData).unmount()

    renderNav('/dashboard')

    expect(activitiesLink()).toHaveAttribute('href', path)
  })

  it.each(['/activities', '/activities/calendar'])('is current and stays on %s', (path) => {
    renderNav(path)

    expect(activitiesLink()).toHaveAttribute('href', path)
    expect(activitiesLink()).toHaveAttribute('aria-current', 'page')
  })
})
