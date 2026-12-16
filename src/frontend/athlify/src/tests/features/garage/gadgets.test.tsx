import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { renderWithRelay } from '../../utils/relay'
import { bicycle, gadget, garage, withMaintenance } from './garageFixtures'

vi.mock('../../../features/garage/bikePhotoApi', () => ({
  getBikePhoto: vi.fn().mockResolvedValue(null),
  putBikePhoto: vi.fn(),
  deleteBikePhoto: vi.fn(),
}))

const UNKNOWN_REASON = /Kein Service- oder Kaufdatum erfasst/

const cycle = (status: string, overrides: object = {}) => ({
  ...bicycle.maintenanceCycles[0],
  id: `cycle-${status}`,
  name: `Intervall ${status}`,
  status,
  bike: null,
  gadget: { id: gadget.id },
  ...overrides,
})

function renderGarage(data: Parameters<typeof garage>[0] = {}) {
  return renderWithRelay(
    <GaragePage />,
    withMaintenance(() => garage(data)),
    {
      path: '/garage',
      routePath: '/garage',
    },
  )
}

const listRow = async (name: string) =>
  (await screen.findByRole('heading', { level: 3, name })).closest('li')!

const tile = async (name = 'Computer') =>
  await screen.findByRole('button', { name: new RegExp(`^${name}(?!, Details)`) })

const bicycleCard = async (name = 'Gravi') =>
  await screen.findByRole('button', { name: new RegExp(`^${name}.*km`) })

afterEach(() => {
  vi.resetAllMocks()
})

describe('gadget tile', () => {
  it.each([
    ['DUE', '1 fällig'],
    ['DUE_SOON', '1 bald fällig'],
    ['OK', 'Alles in Ordnung'],
  ])('shows the maintenance state %s', async (status, label) => {
    renderGarage({ gadgets: [{ ...gadget, maintenanceCycles: [cycle(status)] }] })

    expect(await tile()).toHaveTextContent(label)
  })

  it('shows no maintenance state without cycles', async () => {
    renderGarage()

    expect(await tile()).not.toHaveTextContent(/fällig|Alles in Ordnung/)
  })

  it('names the model and the bicycles, and no distance', async () => {
    renderGarage()

    expect(await tile()).toHaveTextContent('Garmin Edge · An Gravi')
    expect(await tile()).not.toHaveTextContent(/km/)
  })

  it('leaves the bicycles out when it is not mounted', async () => {
    renderGarage({ gadgets: [{ ...gadget, bikes: [] }] })

    expect(await tile()).not.toHaveTextContent('An ')
  })
})

describe('bicycle card', () => {
  it('names the mounted gadgets and shows their worst status', async () => {
    renderGarage({
      gadgets: [
        { ...gadget, maintenanceCycles: [cycle('OK')] },
        { ...gadget, id: 'gadget-2', nickname: 'Sensor', maintenanceCycles: [cycle('DUE_SOON')] },
      ],
    })

    const card = await bicycleCard()

    expect(card).toHaveTextContent('Computer, Sensor')
    expect(card).toHaveTextContent('Gadgets: 1 bald fällig')
    expect(card).toHaveTextContent('Fahrrad: 1 fällig')
  })

  it('leaves out a gadget that is out of use', async () => {
    renderGarage({
      gadgets: [
        gadget,
        { ...gadget, id: 'gadget-2', nickname: 'Sensor', deactivationDate: '2026-01-01' },
      ],
    })

    const card = await bicycleCard()

    expect(card).toHaveTextContent('Computer')
    expect(card).not.toHaveTextContent('Sensor')
  })

  it('says when no gadget is mounted', async () => {
    renderGarage({ gadgets: [{ ...gadget, bikes: [] }] })

    expect(within(await bicycleCard()).getByText('Gadgets: keine')).toBeVisible()
  })
})

describe('unknown maintenance status', () => {
  it('says why, and only for the unknown cycle', async () => {
    const unknown = cycle('UNKNOWN', { lastServiceDate: null })
    const due = cycle('DUE')
    const page = renderGarage({ gadgets: [{ ...gadget, maintenanceCycles: [unknown, due] }] })

    await page.user.click(await screen.findByRole('button', { name: 'Intervall UNKNOWN' }))
    expect(await listRow('Intervall UNKNOWN')).toHaveTextContent(UNKNOWN_REASON)
    await page.user.click(screen.getByRole('button', { name: 'Intervall DUE' }))
    expect(await listRow('Intervall DUE')).not.toHaveTextContent(UNKNOWN_REASON)
  })
})
