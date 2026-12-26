import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { refreshAccessToken } from '../../../auth/refresh'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'
import { StoredImage } from '../../../components/photo/StoredImage'

vi.mock('../../../auth/refresh', () => ({
  refreshAccessToken: vi.fn(),
}))

const renderImage = () =>
  render(
    <ChakraProviderAthlify>
      <StoredImage photoId="photo-1" sizes="20rem" alt="Foto" fallback={<span>Kein Foto</span>} />
    </ChakraProviderAthlify>,
  )

describe('StoredImage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('offers every stored size to the browser', () => {
    renderImage()

    expect(screen.getByRole('img', { name: 'Foto' })).toHaveAttribute(
      'srcset',
      '/api/images/photo-1?size=200 200w, /api/images/photo-1?size=600 600w, /api/images/photo-1?size=1200 1200w, /api/images/photo-1?size=2560 2560w',
    )
  })

  it('refreshes the session once and then shows the fallback', async () => {
    vi.mocked(refreshAccessToken).mockResolvedValue('new-token')
    renderImage()
    const first = screen.getByRole('img', { name: 'Foto' })

    fireEvent.error(first)
    await waitFor(() => expect(screen.getByRole('img', { name: 'Foto' })).not.toBe(first))
    fireEvent.error(screen.getByRole('img', { name: 'Foto' }))

    expect(await screen.findByText('Kein Foto')).toBeVisible()
    expect(refreshAccessToken).toHaveBeenCalledOnce()
  })
})
