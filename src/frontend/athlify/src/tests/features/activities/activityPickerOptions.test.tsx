import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'
import { gadgetOption } from '../../../features/activities/activityPickerOptions'
import { getEquipmentPhoto } from '../../../features/garage/equipmentPhotoApi'

vi.mock('../../../features/garage/equipmentPhotoApi', () => ({
  getEquipmentPhoto: vi.fn(),
  putEquipmentPhoto: vi.fn(),
  deleteEquipmentPhoto: vi.fn(),
}))

describe('gadgetOption', () => {
  it('shows the photo of a gadget in the picker', async () => {
    vi.mocked(getEquipmentPhoto).mockResolvedValue(new Blob(['image']))
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:gadget')

    const { visual } = gadgetOption({ brand: 'Garmin', model: 'Edge', uid: 'g-1', hasPhoto: true })
    const { container } = render(<ChakraProviderAthlify>{visual}</ChakraProviderAthlify>)

    await waitFor(() =>
      expect(container.querySelector('img')).toHaveAttribute('src', 'blob:gadget'),
    )
    expect(getEquipmentPhoto).toHaveBeenCalledWith('gadget', 'g-1', expect.anything())
    createObjectUrl.mockRestore()
  })

  it('requests no photo for a gadget without one', () => {
    vi.mocked(getEquipmentPhoto).mockClear()

    const { visual } = gadgetOption({ brand: 'Garmin', model: 'Edge', uid: 'g-1', hasPhoto: false })
    const { container } = render(<ChakraProviderAthlify>{visual}</ChakraProviderAthlify>)

    expect(container.querySelector('img')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(getEquipmentPhoto).not.toHaveBeenCalled()
  })
})
