import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PhotoInput } from '../../../components/photo/PhotoInput'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'

const getCroppedImage = vi.fn()
const rotatePhoto = vi.fn()

vi.mock('../../../components/photo/rotatePhoto', () => ({
  rotatePhoto: (...args: unknown[]) => rotatePhoto(...args),
}))

vi.mock('@ark-ui/react/image-cropper', async (importOriginal) => {
  const original = await importOriginal<typeof import('@ark-ui/react/image-cropper')>()
  return {
    ...original,
    useImageCropper: (...args: Parameters<typeof original.useImageCropper>) => {
      const api = original.useImageCropper(...args)
      return { ...api, getCroppedImage }
    },
  }
})

const onPhoto = vi.fn()
const onProblem = vi.fn()

function renderInput() {
  render(
    <ChakraProviderAthlify>
      <PhotoInput
        inputRef={createRef<HTMLInputElement>()}
        aspectRatio={1}
        onPhoto={onPhoto}
        onProblem={onProblem}
      />
    </ChakraProviderAthlify>,
  )
  return userEvent.setup({ applyAccept: false })
}

const chooser = () => screen.getByLabelText('Foto auswählen', { selector: 'input' })
const jpeg = () => new File(['image'], 'IMG_1.jpeg', { type: 'image/jpeg' })

describe('PhotoInput', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    URL.createObjectURL = vi.fn(() => 'blob:source')
    URL.revokeObjectURL = vi.fn()
  })

  it('hands on the cropped photo', async () => {
    getCroppedImage.mockResolvedValue(new Blob(['cropped'], { type: 'image/jpeg' }))
    const user = renderInput()

    await user.upload(chooser(), jpeg())
    const dialog = await screen.findByRole('dialog', { name: 'Foto bearbeiten' })
    await user.click(screen.getByRole('button', { name: 'Übernehmen' }))

    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(getCroppedImage).toHaveBeenCalledWith({
      type: 'image/jpeg',
      quality: 0.9,
      maxSize: { width: 2560, height: 2560 },
    })
    expect(onPhoto).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'photo.jpg' }),
      expect.objectContaining({ name: 'IMG_1.jpeg' }),
    )
  })

  it('crops the rotated photo', async () => {
    rotatePhoto.mockResolvedValue(new File(['turned'], 'photo.png', { type: 'image/png' }))
    getCroppedImage.mockResolvedValue(new Blob(['cropped'], { type: 'image/png' }))
    const user = renderInput()

    await user.upload(chooser(), jpeg())
    await screen.findByRole('dialog', { name: 'Foto bearbeiten' })
    await user.click(screen.getByRole('button', { name: 'Nach rechts drehen' }))
    await user.click(screen.getByRole('button', { name: 'Übernehmen' }))

    expect(rotatePhoto).toHaveBeenCalledWith(expect.objectContaining({ name: 'IMG_1.jpeg' }), 1)
    await waitFor(() =>
      expect(onPhoto).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'photo.png' }),
        expect.objectContaining({ name: 'IMG_1.jpeg' }),
      ),
    )
  })

  it('keeps nothing when the crop is cancelled', async () => {
    const user = renderInput()

    await user.upload(chooser(), jpeg())
    const dialog = await screen.findByRole('dialog', { name: 'Foto bearbeiten' })
    await user.click(screen.getByRole('button', { name: 'Abbrechen' }))

    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(onPhoto).not.toHaveBeenCalled()
  })

  it('reports an unsupported file without opening the cropper', async () => {
    const user = renderInput()

    await user.upload(chooser(), new File(['x'], 'a.gif', { type: 'image/gif' }))

    expect(onProblem).toHaveBeenCalledWith('photo.unsupportedType')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
