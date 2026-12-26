import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadPhoto, removePhoto, uploadPhoto } from '../../../components/photo/photoRequests'
import { AvatarPanel } from '../../../features/settings/AvatarPanel'
import { renderWithRelay } from '../../utils/relay'

vi.mock('../../../components/photo/photoRequests', () => ({
  uploadPhoto: vi.fn(),
  removePhoto: vi.fn(),
  loadPhoto: vi.fn(),
}))

vi.mock('../../../components/photo/PhotoCropDialog', async () => ({
  PhotoCropDialog: (await import('../../utils/CropDialogStub')).CropDialogStub,
}))

const renderPanel = (avatarId: string | null) =>
  renderWithRelay(
    <AvatarPanel avatarId={avatarId} name="Luca Muster" />,
    () => ({ data: { me: { id: 'user-1', avatarId: null } } }),
    { path: '/settings', routePath: '/settings' },
  )

describe('AvatarPanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('shows the initials and offers a picture without one', () => {
    renderPanel(null)

    expect(screen.getByText('LM')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bild auswählen' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Bild entfernen' })).not.toBeInTheDocument()
  })

  it('crops the stored picture again and uploads it', async () => {
    const stored = new File(['stored'], 'photo.webp', { type: 'image/webp' })
    vi.mocked(loadPhoto).mockResolvedValue(stored)
    URL.createObjectURL = vi.fn(() => 'blob:stored')
    URL.revokeObjectURL = vi.fn()
    const { user } = renderPanel('photo-1')

    await user.click(screen.getByRole('button', { name: 'Bild bearbeiten' }))

    expect(loadPhoto).toHaveBeenCalledWith('photo-1')
    expect(await screen.findByText('Das Profilbild wurde gespeichert.')).toBeVisible()
    expect(uploadPhoto).toHaveBeenCalledWith('/api/users/me/avatar', stored)
  })

  it('removes the picture', async () => {
    const { user } = renderPanel('photo-1')
    expect(screen.getByRole('img', { name: 'Profilbild von Luca Muster' })).toHaveAttribute(
      'src',
      '/api/images/photo-1?size=200',
    )

    await user.click(screen.getByRole('button', { name: 'Bild entfernen' }))

    expect(removePhoto).toHaveBeenCalledWith('/api/users/me/avatar')
    expect(await screen.findByText('Das Profilbild wurde entfernt.')).toBeVisible()
  })

  it('reports a failed removal', async () => {
    vi.mocked(removePhoto).mockRejectedValue(new Error('offline'))
    const { user } = renderPanel('photo-1')

    await user.click(screen.getByRole('button', { name: 'Bild entfernen' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Das Profilbild konnte nicht gespeichert werden.',
    )
  })
})
