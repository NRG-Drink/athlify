import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { renderWithRelay } from '../../utils/relay'
import { bicycle, garage, withMaintenance } from './garageFixtures'

vi.mock('../../../features/garage/equipmentPhotoApi', () => ({
  putEquipmentPhoto: vi.fn(),
  deleteEquipmentPhoto: vi.fn(),
}))

const LIST = 'MaintenanceListQuery'
const base = bicycle.maintenanceCycles[0]

const interval = (id: string, name: string, overrides: object = {}) => ({
  ...base,
  id,
  name,
  status: 'OK',
  distanceSinceService: 100,
  ...overrides,
})

function renderList(cycles: readonly object[], path = '/garage') {
  const data = { bikes: [{ ...bicycle, maintenanceCycles: cycles }], gadgets: [] }
  return renderWithRelay(
    <GaragePage />,
    withMaintenance(() => garage(data)),
    {
      path,
      routePath: '/garage',
      otherRoutes: [{ path: '/garage/showroom', element: <GaragePage /> }],
    },
  )
}

const list = () => screen.findByRole('list', { name: 'Wartungsintervalle, dringendste zuerst' })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('maintenance list', () => {
  it('comes with the page query and sends its own only for a filtered list', async () => {
    const page = renderList([
      interval('1', 'Kette'),
      interval('2', 'Lager', { status: 'INACTIVE' }),
    ])

    await list()
    expect(page.calls(LIST)).toHaveLength(0)

    await act(async () => screen.getByRole('button', { name: /^Inaktive Intervalle/ }).click())

    expect(await screen.findByRole('heading', { name: 'Lager' })).toBeVisible()
    expect(page.calls(LIST)).toHaveLength(1)
  })

  it('keeps the order of the server', async () => {
    renderList([
      interval('1', 'Gut'),
      interval('2', 'Fällig', { status: 'DUE' }),
      interval('3', 'Bald', { status: 'DUE_SOON' }),
    ])

    const names = within(await list())
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)

    expect(names).toEqual(['Fällig', 'Bald', 'Gut'])
  })

  it('describes each bar in words', async () => {
    renderList([
      interval('1', 'Kette', {
        status: 'DUE',
        intervalDistance: 500,
        distanceSinceService: 600,
        intervalDays: 100,
        daysSinceService: 30,
      }),
    ])

    expect(
      await screen.findByRole('img', { name: 'Fällig, noch 70 Tage, 100 km überfällig' }),
    ).toBeVisible()
  })

  it('shows the dates and the description only in the open row, one row at a time', async () => {
    const page = renderList([
      interval('1', 'Kette', { intervalDays: 100, daysSinceService: 30 }),
      interval('2', 'Bremse', { description: 'Beläge prüfen' }),
    ])
    const first = await screen.findByRole('button', { name: 'Kette' })
    const second = screen.getByRole('button', { name: 'Bremse' })

    expect(screen.queryByText('Beläge prüfen')).not.toBeInTheDocument()
    await page.user.click(first)

    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('11.04.2026')).toBeVisible()

    await page.user.click(second)

    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Beläge prüfen')).toBeVisible()
  })

  it('opens from a click anywhere in the row, but not from its actions or details', async () => {
    const page = renderList([interval('1', 'Kette', { description: 'Glieder messen' })])
    const name = await screen.findByRole('button', { name: 'Kette' })

    await page.user.click(screen.getByRole('img'))
    expect(name).toHaveAttribute('aria-expanded', 'true')

    await page.user.click(screen.getByText('Glieder messen'))
    await page.user.click(screen.getByRole('button', { name: 'Aktionen für «Kette · Gravi»' }))
    await page.user.click(await screen.findByRole('menuitem', { name: 'Intervall löschen' }))
    expect(name).toHaveAttribute('aria-expanded', 'true')
  })

  it('asks the server for the inactive intervals and offers to log them in the menu', async () => {
    const page = renderList([
      interval('1', 'Kette'),
      interval('2', 'Winter', { status: 'INACTIVE' }),
    ])

    await page.user.click(
      await screen.findByRole('button', { name: 'Inaktive Intervalle anzeigen (1)' }),
    )

    expect(await screen.findByRole('button', { name: 'Winter' })).toBeVisible()
    expect(page.calls(LIST).at(-1)).toMatchObject({ status: ['INACTIVE'] })
    expect(screen.queryByRole('button', { name: /^Service erfassen/ })).not.toBeInTheDocument()

    await page.user.click(screen.getByRole('button', { name: 'Aktionen für «Winter · Gravi»' }))
    await page.user.click(await screen.findByRole('menuitem', { name: 'Service erfassen' }))

    expect(
      await screen.findByRole('dialog', { name: 'Service erfassen: Winter · Gravi' }),
    ).toBeVisible()
  })

  it('asks only for the intervals of the item in the showroom', async () => {
    const page = renderList([interval('1', 'Kette')], `/garage/showroom?equipment=${bicycle.id}`)

    await list()

    expect(page.calls(LIST)[0]).toMatchObject({
      bike: bicycle.id,
      gadget: null,
      status: ['DUE', 'DUE_SOON', 'UNKNOWN', 'OK', 'INACTIVE'],
    })
  })

  it('loads the next page when its end is reached', async () => {
    let reachEnd = () => {}
    let observedIn: Element | null | undefined
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          callback: (entries: { isIntersecting: boolean }[]) => void,
          options?: { root?: Element | null },
        ) {
          observedIn = options?.root
          reachEnd = () => callback([{ isIntersecting: true }])
        }
        observe() {}
        disconnect() {}
      },
    )
    const page = renderList(
      Array.from({ length: 25 }, (_, index) => interval(String(index), `Intervall ${index}`)),
    )

    expect(within(await list()).getAllByRole('listitem')).toHaveLength(20)
    expect(observedIn).toBe(screen.getByRole('region', { name: 'Wartungsintervalle, scrollbar' }))
    act(() => reachEnd())

    await waitFor(async () =>
      expect(within(await list()).getAllByRole('listitem')).toHaveLength(25),
    )
    expect(page.calls('MaintenanceListPaginationQuery')).toHaveLength(1)
  })
})
