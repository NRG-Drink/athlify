import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'
import { gadgetOption } from '../../../features/activities/activityPickerOptions'

const renderVisual = (photoId: string | null) => {
  const { visual } = gadgetOption({ brand: 'Garmin', model: 'Edge', uid: 'g-1', photoId })
  return render(<ChakraProviderAthlify>{visual}</ChakraProviderAthlify>)
}

describe('gadgetOption', () => {
  it('shows the thumbnail of a gadget photo in the picker', () => {
    const { container } = renderVisual('photo-1')

    expect(container.querySelector('img')).toHaveAttribute('src', '/api/images/photo-1?size=thumb')
  })

  it('requests no photo for a gadget without one', () => {
    const { container } = renderVisual(null)

    expect(container.querySelector('img')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
  })
})
