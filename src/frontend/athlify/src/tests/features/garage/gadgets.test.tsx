import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { renderWithRelay } from '../../utils/relay'
import { bicycle, gadget, garage } from './garageFixtures'

vi.mock('../../../features/garage/vehiclePhotoApi', () => ({
  getVehiclePhoto: vi.fn().mockResolvedValue(null),
  putVehiclePhoto: vi.fn(),
  deleteVehiclePhoto: vi.fn(),
}))

const NO_PURCHASE_DATE = 'Ohne Kaufdatum: alle Fahrten der Velos'
const UNKNOWN_REASON = /Letzter Service: — \(kein Service- oder Kaufdatum erfasst\)/

const cycle = (status: string, overrides: object = {}) => ({
  ...bicycle.maintenanceCycles[0],
  id: `cycle-${status}`,
  name: `Intervall ${status}`,
  status,
  vehicle: null,
  gadget: { id: gadget.id },
  ...overrides,
})

function renderGarage(data: Parameters<typeof garage>[0] = {}) {
  return renderWithRelay(<GaragePage />, () => garage(data), {
    path: '/garage',
    routePath: '/garage',
  })
}

const listRow = async (name = 'Computer') =>
  (await screen.findByRole('heading', { level: 3, name })).closest('li')!

const bicycleCard = async (name = 'Gravi') =>
  (await screen.findByRole('heading', { level: 3, name })).closest('article')!

afterEach(() => {
  vi.resetAllMocks()
})

describe('gadget row', () => {
  it.each([
    [1240.5, /Gesamt\s*1.240[.,]5\s*km/],
    [0, /Gesamt\s*0[.,]0\s*km/],
  ])('shows a distance of %s kilometres', async (totalDistance, text) => {
    renderGarage({ gadgets: [{ ...gadget, totalDistance }] })

    expect(await listRow()).toHaveTextContent(text)
  })

  it.each([
    ['DUE', '1 fällig'],
    ['DUE_SOON', '1 bald fällig'],
    ['OK', 'Alles in Ordnung'],
  ])('shows the maintenance state %s', async (status, label) => {
    renderGarage({ gadgets: [{ ...gadget, maintenanceCycles: [cycle(status)] }] })

    expect(within(await listRow()).getByText(label)).toBeVisible()
  })

  it('shows no maintenance state without cycles', async () => {
    renderGarage()

    expect(await listRow()).not.toHaveTextContent(/fällig|Alles in Ordnung/)
  })

  it('says that a mounted gadget without purchase date counts all rides', async () => {
    renderGarage()

    expect(within(await listRow()).getByText(NO_PURCHASE_DATE)).toBeVisible()
  })

  it.each([
    ['has a purchase date', { purchaseDate: '2026-02-01' }],
    ['is not mounted', { vehicles: [] }],
  ])('leaves the note out when the gadget %s', async (_, overrides) => {
    renderGarage({ gadgets: [{ ...gadget, ...overrides }] })

    expect(within(await listRow()).queryByText(NO_PURCHASE_DATE)).not.toBeInTheDocument()
  })
})

describe('bicycle card', () => {
  it('names the mounted gadgets', async () => {
    renderGarage({
      gadgets: [gadget, { ...gadget, id: 'gadget-2', nickname: 'Sensor' }],
    })

    expect(within(await bicycleCard()).getByText('Gadgets: Computer, Sensor')).toBeVisible()
  })

  it('leaves out a gadget that is out of use', async () => {
    renderGarage({
      gadgets: [
        gadget,
        { ...gadget, id: 'gadget-2', nickname: 'Sensor', deactivationDate: '2026-01-01' },
      ],
    })

    expect(within(await bicycleCard()).getByText('Gadgets: Computer')).toBeVisible()
  })

  it('says when no gadget is mounted', async () => {
    renderGarage({ gadgets: [{ ...gadget, vehicles: [] }] })

    expect(within(await bicycleCard()).getByText('Gadgets: keine')).toBeVisible()
  })
})

describe('unknown maintenance status', () => {
  it('says why, and only for the unknown cycle', async () => {
    const unknown = cycle('UNKNOWN', { lastServiceDate: null })
    const due = cycle('DUE')
    renderGarage({ gadgets: [{ ...gadget, maintenanceCycles: [unknown, due] }] })

    expect(await listRow('Intervall UNKNOWN')).toHaveTextContent(UNKNOWN_REASON)
    expect(await listRow('Intervall DUE')).not.toHaveTextContent(UNKNOWN_REASON)
  })
})
