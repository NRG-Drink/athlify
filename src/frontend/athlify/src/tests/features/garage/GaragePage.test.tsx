import { act, screen, within } from '@testing-library/react'
import i18n from 'i18next'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import {
  getVehiclePhoto,
  putVehiclePhoto,
} from '../../../features/garage/vehiclePhotoApi'
import { renderWithRelay, type Handler } from '../../utils/relay'

vi.mock('../../../features/garage/vehiclePhotoApi', () => ({
  getVehiclePhoto: vi.fn().mockResolvedValue(null),
  putVehiclePhoto: vi.fn(),
  deleteVehiclePhoto: vi.fn(),
}))

const bicycle = {
  id: 'vehicle-1',
  uid: 'e91b60c0-22ce-4a31-9df5-6dca3f18125d',
  hasPhoto: false,
  brand: 'Canyon',
  model: 'Grail',
  nickname: 'Gravi',
  purchaseDate: '2026-09-12',
  deactivationDate: null,
  description: null,
  price: null,
  source: 'MANUAL',
  totalDistance: 1240.5,
  tags: [{ id: 'tag-1', name: 'Gravel' }],
  maintenanceCycles: [
    {
      id: 'cycle-1',
      name: 'Kette reinigen',
      intervalDistance: 500,
      intervalDays: null,
      lastServiceDate: '2026-01-01',
      description: 'Kette und Kassette prüfen',
      distanceSinceService: 600,
      daysSinceService: 30,
      status: 'DUE',
      vehicle: { id: 'vehicle-1' },
      gadget: null,
    },
  ],
}

const gadget = {
  id: 'gadget-1',
  brand: 'Garmin',
  model: 'Edge',
  nickname: 'Computer',
  purchaseDate: null,
  deactivationDate: null,
  description: null,
  price: null,
  source: 'MANUAL',
  tags: [],
  vehicles: [{ id: 'vehicle-1', nickname: 'Gravi', brand: 'Canyon', model: 'Grail' }],
  maintenanceCycles: [],
}

const garage = ({
  vehicles = [bicycle],
  gadgets = [gadget],
}: {
  vehicles?: readonly object[] | null
  gadgets?: readonly object[] | null
} = {}) => ({
  data: {
    vehicles: { nodes: vehicles, pageInfo: { hasNextPage: false } },
    gadgets: { nodes: gadgets, pageInfo: { hasNextPage: false } },
  },
})

function renderPage(handler: Handler = () => garage(), path = '/garage') {
  return renderWithRelay(<GaragePage />, handler, { path, routePath: '/garage' })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
  void i18n.changeLanguage('de')
})

describe('GaragePage', () => {
  it('shows bicycles, gadgets and maintenance together', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Garage' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Velos' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Wartung' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 3, name: 'Gravi' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 3, name: 'Computer' })).toBeVisible()
    expect(screen.getAllByText('Fällig')).toHaveLength(2)
    expect(screen.getAllByRole('heading', { name: 'Kette reinigen' })).toHaveLength(1)
  })

  it('keeps an old tab URL as a full Garage page', async () => {
    renderPage(() => garage(), '/garage?tab=gadgets')

    expect(await screen.findByRole('heading', { level: 2, name: 'Velos' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Wartung' })).toBeVisible()
  })

  it('shows independent empty states and keeps create actions available', async () => {
    renderPage(() => garage({ vehicles: [], gadgets: [] }))

    expect(await screen.findByText('Noch keine Velos')).toBeVisible()
    expect(screen.getByText('Noch keine Gadgets')).toBeVisible()
    expect(screen.getByText('Keine Wartungsintervalle')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Velo hinzufügen' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Gadget hinzufügen' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Wartungsintervall hinzufügen' })).toBeDisabled()
  })

  it('does not turn a missing equipment connection into an empty state', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderPage(() => ({
      ...garage({ gadgets: null }),
      errors: [{ message: 'gadget query failed' }],
    }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Die Garage konnte nicht geladen werden.',
    )
    expect(screen.queryByText('Noch keine Gadgets')).not.toBeInTheDocument()
  })

  it('opens the bicycle form from the section action', async () => {
    const { user } = renderPage()
    await screen.findByRole('heading', { level: 2, name: 'Velos' })

    await user.click(screen.getByRole('button', { name: 'Velo hinzufügen' }))

    const dialog = screen.getByRole('dialog', { name: 'Velo hinzufügen' })
    expect(within(dialog).getByLabelText('Marke')).toBeVisible()
    expect(within(dialog).getByLabelText('Modell')).toBeVisible()
    expect(within(dialog).getByLabelText('Foto auswählen')).toBeVisible()
  })

  it('clears equipment validation and creates maintenance after selecting a bicycle', async () => {
    const { user, calls } = renderPage((operation) => {
      if (operation === 'GaragePageQuery') return garage()
      if (operation === 'useGarageMutationsCreateCycleMutation') {
        return { data: { createMaintenanceCycle: { id: 'cycle-created' } } }
      }
      return { data: null }
    })

    await screen.findByRole('heading', { level: 2, name: 'Wartung' })
    await user.click(screen.getByRole('button', { name: 'Wartungsintervall hinzufügen' }))
    const dialog = screen.getByRole('dialog', { name: 'Wartungsintervall hinzufügen' })
    await user.type(within(dialog).getByLabelText('Name des Intervalls'), 'Service')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(within(dialog).getByText('Wähle ein Velo oder Gadget aus.')).toBeVisible()

    await user.selectOptions(
      within(dialog).getByLabelText('Velo oder Gadget'),
      'vehicle:vehicle-1',
    )

    expect(within(dialog).queryByText('Wähle ein Velo oder Gadget aus.')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(calls('useGarageMutationsCreateCycleMutation')).toHaveLength(1)
    expect(calls('useGarageMutationsCreateCycleMutation')[0]).toMatchObject({
      maintenanceCycle: { vehicleId: 'vehicle-1', gadgetId: null },
    })
  })

  it('does not request absent photos and retries a failed upload without recreating the bicycle', async () => {
    let saved = false
    vi.mocked(putVehiclePhoto)
      .mockRejectedValueOnce(new Error('upload failed'))
      .mockResolvedValueOnce()
    const { user, calls } = renderPage((operation) => {
      if (operation === 'GaragePageQuery') {
        return garage({ vehicles: saved ? [{ ...bicycle, hasPhoto: true }] : [], gadgets: [] })
      }
      if (operation === 'useGarageMutationsCreateVehicleMutation') {
        saved = true
        return {
          data: {
            createVehicle: {
              id: 'vehicle-created',
              uid: bicycle.uid,
            },
          },
        }
      }
      return { data: null }
    })

    await screen.findByRole('heading', { level: 2, name: 'Velos' })
    expect(getVehiclePhoto).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Velo hinzufügen' }))
    const dialog = screen.getByRole('dialog', { name: 'Velo hinzufügen' })
    await user.type(within(dialog).getByLabelText('Marke'), 'Canyon')
    await user.type(within(dialog).getByLabelText('Modell'), 'Endurace')
    await user.upload(
      within(dialog).getByLabelText('Foto auswählen'),
      new File(['image'], 'bike.png', { type: 'image/png' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(await screen.findByText(/Velo wurde gespeichert, aber das Foto/)).toBeVisible()
    expect(calls('useGarageMutationsCreateVehicleMutation')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))

    expect(putVehiclePhoto).toHaveBeenCalledTimes(2)
    expect(calls('useGarageMutationsCreateVehicleMutation')).toHaveLength(1)
  })

  it('translates all three section headings', async () => {
    await act(() => i18n.changeLanguage('en'))
    renderPage()

    expect(await screen.findByRole('heading', { level: 2, name: 'Bicycles' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Maintenance' })).toBeVisible()
  })
})
