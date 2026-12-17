import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  EquipmentPreviewCard,
  type EquipmentKind,
} from '../../../features/garage/EquipmentPreviewCard'
import { getEquipmentPhoto } from '../../../features/garage/equipmentPhotoApi'
import { renderWithRelay } from '../../utils/relay'

vi.mock('../../../features/garage/equipmentPhotoApi', () => ({
  getEquipmentPhoto: vi.fn(),
  putEquipmentPhoto: vi.fn(),
  deleteEquipmentPhoto: vi.fn(),
}))

const cycle = (overrides: Record<string, unknown>) => ({
  id: 'cycle-1',
  status: 'OK',
  intervalDistance: null,
  intervalDays: null,
  distanceSinceService: 0,
  daysSinceService: null,
  ...overrides,
})

const node = (
  kind: EquipmentKind,
  nickname: string | null,
  maintenanceCycles: unknown[],
  hasPhoto = false,
) => ({
  data: {
    node: {
      __typename: kind === 'bike' ? 'Bike' : 'Gadget',
      __isEquipment: kind === 'bike' ? 'Bike' : 'Gadget',
      id: `${kind}-1`,
      uid: `${kind}-uid-1`,
      brand: 'Canyon',
      model: 'Grail',
      nickname,
      maintenanceCycles,
      hasPhoto,
    },
  },
})

async function openCard(kind: EquipmentKind, response: ReturnType<typeof node>) {
  const view = renderWithRelay(
    <EquipmentPreviewCard equipmentId={`${kind}-1`} kind={kind} label="Canyon Grail" />,
    () => response,
  )
  await view.user.click(screen.getByRole('button', { name: 'Canyon Grail, Details anzeigen' }))
  return screen.findByRole('dialog', { name: 'Canyon Grail' })
}

describe('EquipmentPreviewCard', () => {
  it('shows the nickname as the header with brand and model below', async () => {
    const card = await openCard('bike', node('bike', 'Blitz', []))

    expect(await screen.findByRole('link', { name: 'Blitz in der Garage öffnen' })).toHaveAttribute(
      'href',
      '/garage/showroom?equipment=bike-1',
    )
    expect(within(card).getByText('Canyon Grail')).toBeVisible()
    expect(screen.getByRole('img', { name: 'Fahrrad' })).toBeInTheDocument()
  })

  it('shows the days left when the interval has no distance', async () => {
    await openCard('bike', node('bike', null, [cycle({ intervalDays: 30, daysSinceService: 18 })]))

    expect(
      await screen.findByRole('link', { name: 'Nächste Wartung in 12 Tagen, Wartung öffnen' }),
    ).toBeVisible()
  })

  it('marks a due maintenance and shows the most urgent interval', async () => {
    await openCard(
      'bike',
      node('bike', null, [
        cycle({ id: 'ok', intervalDistance: 1000, distanceSinceService: 100 }),
        cycle({ id: 'due', status: 'DUE', intervalDistance: 500, distanceSinceService: 600 }),
      ]),
    )

    expect(
      await screen.findByRole('link', { name: 'Nächste Wartung Fällig, Wartung öffnen' }),
    ).toHaveAttribute('href', '/garage/showroom?equipment=bike-1&section=maintenance')
  })

  it('hides the maintenance row without intervals and marks a gadget with its icon', async () => {
    await openCard('gadget', node('gadget', null, []))

    await screen.findByRole('link', { name: 'Canyon Grail in der Garage öffnen' })
    expect(screen.queryByText('Nächste Wartung')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Gadget' })).toBeInTheDocument()
  })

  it('shows the photo of a gadget', async () => {
    vi.mocked(getEquipmentPhoto).mockResolvedValue(new Blob(['image']))
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:gadget')

    const card = await openCard('gadget', node('gadget', 'Computer', [], true))

    await waitFor(() =>
      expect(within(card).getByRole('img', { name: 'Foto von Computer' })).toHaveAttribute(
        'src',
        'blob:gadget',
      ),
    )
    expect(getEquipmentPhoto).toHaveBeenCalledWith('gadget', 'gadget-uid-1', expect.anything())
    createObjectUrl.mockRestore()
  })
})
