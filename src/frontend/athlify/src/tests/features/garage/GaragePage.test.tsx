import { act, screen, waitFor, within } from '@testing-library/react'
import i18n from 'i18next'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { stubSeparateAnimationFrames } from '../../utils/animationFrames'
import { createTestEnvironment, renderWithRelay, type Handler } from '../../utils/relay'

const QUERY = 'GaragePageQuery'

/** `1'240.5` in de-CH; the grouping apostrophe differs between ICU versions. */
const swissThousands = /^1['’]240\.5$/

afterEach(() => {
  vi.unstubAllGlobals()
})

const gravi = {
  id: 'v-gravi',
  brand: 'Canyon',
  model: 'Grail',
  nickname: 'Gravi',
  purchaseDate: '2026-09-12',
  deactivationDate: null,
  source: 'STRAVA',
  totalDistance: 1240.5,
  tags: [
    { id: 't-1', name: 'Gravel' },
    { id: 't-2', name: 'Alltag' },
    { id: 't-3', name: 'Winter' },
  ],
}

const cube = {
  id: 'v-cube',
  brand: 'Cube',
  model: 'Attain',
  nickname: null,
  purchaseDate: null,
  deactivationDate: null,
  source: 'MANUAL',
  totalDistance: 0,
  tags: [],
}

const retired = {
  ...cube,
  id: 'v-retired',
  nickname: 'Alt-Velo',
  deactivationDate: '2020-03-12',
}

const garage = (nodes: readonly object[] = [gravi, cube], hasNextPage = false) => ({
  data: { vehicles: { nodes, pageInfo: { hasNextPage } } },
})

function renderPage(handler: Handler = () => garage(), path = '/garage') {
  return renderWithRelay(<GaragePage />, handler, { path, routePath: '/garage' })
}

const list = () => screen.findByRole('list', { name: 'Deine Velos' })
const card = (name: string) => within(screen.getByRole('article', { name }))
const tab = (name: string) => screen.getByRole('tab', { name })

describe('GaragePage', () => {
  describe('bicycle list', () => {
    it('is a named list with one entry and heading per bicycle', async () => {
      renderPage()

      const bicycles = await list()
      expect(screen.getByRole('heading', { level: 1, name: 'Garage' })).toBeVisible()
      expect(within(bicycles).getAllByRole('listitem')).toHaveLength(2)
      expect(within(bicycles).getAllByRole('heading', { level: 2 })).toHaveLength(2)
      expect(screen.getByText('2 Velos')).toBeVisible()
    })

    it('shows brand and model under a nickname only', async () => {
      renderPage()
      await list()

      expect(card('Gravi').getByText('Canyon Grail')).toBeVisible()
      expect(card('Cube Attain').getAllByText('Cube Attain')).toHaveLength(1)
    })

    it('shows every tag, the source and the purchase date', async () => {
      renderPage()
      await list()

      for (const name of ['Gravel', 'Alltag', 'Winter']) {
        expect(card('Gravi').getByText(name)).toBeVisible()
      }
      expect(card('Gravi').getByText('Strava')).toBeVisible()
      expect(card('Gravi').getByText('Kaufdatum: 12.09.2026')).toBeVisible()
      expect(card('Cube Attain').getByText('Manuell')).toBeVisible()
    })

    it('shows the total distance with its label and unit', async () => {
      renderPage()
      await list()

      expect(card('Gravi').getByText('Gesamt')).toBeVisible()
      expect(card('Gravi').getByText(swissThousands)).toBeVisible()
      expect(card('Gravi').getByText('km')).toBeVisible()
    })

    it('keeps a distance of zero as a value', async () => {
      renderPage()
      await list()

      expect(card('Cube Attain').getByText('0.0')).toBeVisible()
    })

    it('says that a missing purchase date was not recorded', async () => {
      renderPage()
      await list()

      expect(card('Cube Attain').getByText('Kaufdatum: — (nicht erfasst)')).toBeVisible()
    })

    it('marks only the deactivated bicycle, with the date', async () => {
      renderPage(() => garage([gravi, retired]))
      await list()

      expect(card('Alt-Velo').getByText('Deaktiviert am 12.03.2020')).toBeVisible()
      expect(card('Gravi').queryByText(/Deaktiviert/)).not.toBeInTheDocument()
    })

    it('lists active bicycles by name and deactivated ones last', async () => {
      renderPage(() => garage([gravi, retired, cube]))

      const headings = within(await list()).getAllByRole('heading', { level: 2 })

      expect(headings.map((heading) => heading.textContent)).toEqual([
        'Cube Attain',
        'Gravi',
        'Alt-Velo',
      ])
    })

    it('is read-only', async () => {
      renderPage()
      const bicycles = within(await list())

      expect(bicycles.queryByRole('button')).not.toBeInTheDocument()
      expect(bicycles.queryByRole('link')).not.toBeInTheDocument()
    })

    it('says when the server has more bicycles than shown', async () => {
      renderPage(() => garage([gravi, cube], true))
      await list()

      expect(screen.getByText('Angezeigt werden nur 2 Velos.')).toBeVisible()
    })

    it('has no such notice when every bicycle is shown', async () => {
      renderPage()
      await list()

      expect(screen.queryByText(/^Angezeigt werden nur/)).not.toBeInTheDocument()
    })

    it('is translated into English', async () => {
      await act(() => i18n.changeLanguage('en'))
      renderPage()

      expect(await screen.findByRole('list', { name: 'Your bicycles' })).toBeVisible()
      expect(tab('Bicycles')).toBeVisible()
      expect(card('Gravi').getByText('Total')).toBeVisible()
      expect(card('Gravi').getByText('Purchase date: 12.09.2026')).toBeVisible()
    })
  })

  describe('states', () => {
    it('shows the tabs and a loading status while the request is open', () => {
      renderPage(() => new Promise(() => {}))

      expect(screen.getByRole('status', { name: 'Wird geladen …' })).toBeVisible()
      expect(tab('Velos')).toBeVisible()
      expect(tab('Gadgets')).toBeVisible()
      expect(screen.queryByRole('list', { name: 'Deine Velos' })).not.toBeInTheDocument()
    })

    it('explains an empty Garage', async () => {
      renderPage(() => garage([]))

      expect(await screen.findByText('Noch keine Velos')).toBeVisible()
      expect(
        screen.getByText(
          'Velos erfassen kannst du bald. Dann siehst du hier auch ihre Kilometer.',
        ),
      ).toBeVisible()
      expect(screen.queryByRole('list', { name: 'Deine Velos' })).not.toBeInTheDocument()
    })

    it('shows an error and loads again on retry', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      let failing = true
      const { user, calls } = renderPage(() =>
        Promise.resolve(failing ? { data: null, errors: [{ message: 'boom' }] } : garage()),
      )

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Die Garage konnte nicht geladen werden.',
      )
      failing = false
      await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))

      expect(await list()).toBeVisible()
      expect(calls(QUERY)).toHaveLength(2)
    })

    it('shows an error, not an empty Garage, when the bicycles are missing', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      renderPage(() => ({
        data: { vehicles: { nodes: null, pageInfo: { hasNextPage: false } } },
        errors: [{ message: 'distance failed' }],
      }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Die Garage konnte nicht geladen werden.',
      )
      expect(screen.queryByText('Noch keine Velos')).not.toBeInTheDocument()
    })

    it('asks the server again on the next visit', async () => {
      let distance = 100
      const testEnvironment = createTestEnvironment(() =>
        garage([{ ...gravi, totalDistance: distance }]),
      )
      const visit = () =>
        renderWithRelay(<GaragePage />, () => garage(), {
          path: '/garage',
          routePath: '/garage',
          testEnvironment,
        })

      const first = visit()
      expect(await screen.findByText('100.0')).toBeVisible()
      first.unmount()
      distance = 142
      visit()

      expect(await screen.findByText('142.0')).toBeVisible()
      expect(testEnvironment.calls(QUERY)).toHaveLength(2)
    })
  })

  describe('tabs', () => {
    it('opens the tab named in the URL', async () => {
      renderPage(() => garage(), '/garage?tab=gadgets')

      expect(await screen.findByText('Gadgets folgen bald')).toBeVisible()
      expect(tab('Gadgets')).toHaveAttribute('aria-selected', 'true')
      expect(screen.queryByRole('list', { name: 'Deine Velos' })).not.toBeInTheDocument()
    })

    it('writes the chosen tab into the URL without a new history entry or request', async () => {
      const { user, router, calls } = renderPage(() => garage(), '/garage?keep=1')
      await list()

      await user.click(tab('Gadgets'))

      expect(await screen.findByText('Gadgets folgen bald')).toBeVisible()
      expect(router.state.location.search).toBe('?keep=1&tab=gadgets')
      expect(router.state.historyAction).toBe('REPLACE')

      await user.click(tab('Velos'))

      expect(await list()).toBeVisible()
      expect(router.state.location.search).toBe('?keep=1&tab=bicycles')
      expect(calls(QUERY)).toHaveLength(1)
    })

    it('changes the tab with the arrow keys', async () => {
      stubSeparateAnimationFrames()
      const { user, router } = renderPage()
      await list()

      act(() => tab('Velos').focus())
      await user.keyboard('{ArrowRight}')

      await waitFor(() => expect(tab('Gadgets')).toHaveAttribute('aria-selected', 'true'))
      expect(router.state.location.search).toBe('?tab=gadgets')
    })
  })
})
