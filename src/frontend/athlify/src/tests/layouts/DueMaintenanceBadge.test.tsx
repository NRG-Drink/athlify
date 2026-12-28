import { screen, waitFor, within } from '@testing-library/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
// Loaded up front, so no test waits for a lazy page to be compiled.
import '../../features/dashboard/DashboardPage'
import '../../features/events/EventsPage'
import { paths } from '../../navigation/paths'
import { chooseAction } from '../features/garage/garageActions'
import { garage, withMaintenance } from '../features/garage/garageFixtures'
import type { Handler } from '../utils/relay'
import { primaryNav } from '../utils/primaryNav'
import { graphqlError } from '../utils/relay'
import { renderRoute } from '../utils/renderRoute'

vi.mock('../../features/garage/equipmentPhotoApi', () => ({
  putEquipmentPhoto: vi.fn(),
  deleteEquipmentPhoto: vi.fn(),
}))

const COUNT_QUERY = 'useDueMaintenanceCountQuery'

const count = (value: number) => ({ data: { dueMaintenanceCycleCount: value } })

const answering =
  (answer: () => unknown, others: Handler = () => ({ data: {} })): Handler =>
  (operation, variables) =>
    operation === COUNT_QUERY ? answer() : others(operation, variables)

const render = (handler: Handler, path: string = paths.dashboard) =>
  renderRoute(path, undefined, {}, withMaintenance(handler))

const garageLink = (name: RegExp | string = /^Garage/) =>
  within(primaryNav()).findByRole('link', { name })

const dueName = (value: number) => new RegExp(`^Garage\\s*, ${value} Wartungsintervalle? fällig$`)

describe('due maintenance badge', () => {
  it('shows the count on the Garage link and the menu button', async () => {
    render(answering(() => count(3)))

    expect(await garageLink(dueName(3))).toHaveTextContent('3')
    expect(
      screen.getByRole('button', { name: 'Menü öffnen, 3 Wartungsintervalle fällig' }),
    ).toBeVisible()
    expect(screen.getAllByText('3', { exact: true })).toHaveLength(2)
  })

  it('names a single interval in the singular', async () => {
    render(answering(() => count(1)))

    expect(await garageLink('Garage, 1 Wartungsintervall fällig')).toBeVisible()
  })

  it('shows 99+ above 99 and names the real number', async () => {
    render(answering(() => count(150)))

    expect(await garageLink(dueName(150))).toHaveTextContent('99+')
    expect(
      screen.getByRole('button', { name: 'Menü öffnen, 150 Wartungsintervalle fällig' }),
    ).toHaveTextContent('99+')
  })

  it('shows a number without an icon that screen readers skip', async () => {
    render(answering(() => count(3)))
    await garageLink(dueName(3))

    for (const badge of screen.getAllByText('3', { exact: true })) {
      expect(badge).toHaveAttribute('aria-hidden', 'true')
      expect(badge.querySelector('svg')).toBeNull()
    }
  })

  it('adds the count to the Garage entry of the drawer', async () => {
    const { user } = render(answering(() => count(3)))

    await user.click(
      await screen.findByRole('button', { name: 'Menü öffnen, 3 Wartungsintervalle fällig' }),
    )
    const drawer = within(await screen.findByRole('dialog'))

    expect(drawer.getByRole('link', { name: dueName(3) })).toHaveTextContent('3')
  })

  it.each([
    ['nothing is due', () => count(0)],
    ['the request fails', () => graphqlError('SERVER_ERROR')],
  ])('shows nothing when %s', async (_, answer) => {
    const { calls } = render(
      answering(answer, () => garage()),
      paths.garage,
    )
    await screen.findByRole('heading', { level: 1 })
    await waitFor(() => expect(calls(COUNT_QUERY)).toHaveLength(1))

    expect(await garageLink('Garage')).toHaveTextContent(/^Garage$/)
    expect(screen.getByRole('button', { name: 'Menü öffnen' })).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('asks once per page and not again for a changed search', async () => {
    const { calls, router } = render(answering(() => count(2)))
    await garageLink(dueName(2))
    expect(calls(COUNT_QUERY)).toHaveLength(1)

    await act(() => router.navigate(`${paths.dashboard}?period=year`))
    expect(calls(COUNT_QUERY)).toHaveLength(1)

    await act(() => router.navigate(paths.events))
    expect(calls(COUNT_QUERY)).toHaveLength(2)
  })

  it('hides a shown count when a later request fails', async () => {
    let requests = 0
    const { router } = render(
      answering(() => {
        requests += 1
        return requests === 1 ? count(2) : graphqlError('SERVER_ERROR')
      }),
    )
    await garageLink(dueName(2))

    await act(() => router.navigate(paths.events))

    expect(await garageLink('Garage')).toBeVisible()
  })

  it('ignores an answer that a later request has replaced', async () => {
    let answerFirst: (value: unknown) => void = () => {}
    let requests = 0
    const { router } = render(
      answering(() => {
        requests += 1
        return requests === 1 ? new Promise((resolve) => (answerFirst = resolve)) : count(2)
      }),
    )
    await screen.findByRole('heading', { level: 1 })

    await act(() => router.navigate(paths.events))
    await garageLink(dueName(2))
    await act(async () => answerFirst(count(7)))

    expect(await garageLink(dueName(2))).toBeVisible()
  })

  it.each([
    [
      'logging a service',
      'useGarageMutationsUpdateCycleMutation',
      { data: { updateMaintenanceCycle: { id: 'cycle-1' } } },
      async (user: ReturnType<typeof render>['user']) => {
        await user.click(
          await screen.findByRole('button', { name: 'Service erfassen: Kette reinigen · Gravi' }),
        )
        await user.click(await screen.findByRole('button', { name: 'Speichern' }))
      },
    ],
    [
      'deleting a cycle',
      'useGarageMutationsDeleteCycleMutation',
      { data: { deleteMaintenanceCycle: 'cycle-1' } },
      async (user: ReturnType<typeof render>['user']) => {
        await chooseAction(user, 'Kette reinigen · Gravi', 'Intervall löschen')
        await user.click(
          within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Löschen' }),
        )
      },
    ],
  ])(
    'updates after %s without a page change',
    async (_, mutation, response, change) => {
      let due = 1
      const { user } = render(
        answering(
          () => count(due),
          (operation) => {
            if (operation === mutation) {
              due = 0
              return response
            }
            return operation === 'GaragePageQuery' ? garage() : { data: {} }
          },
        ),
        paths.garage,
      )
      await garageLink(dueName(1))

      await change(user)

      expect(await garageLink('Garage')).toBeVisible()
    },
    30_000,
  )
})
