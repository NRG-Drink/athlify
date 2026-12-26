import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PhotoViewer } from '../../../components/photo/PhotoViewer'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'

function renderViewer() {
  render(
    <ChakraProviderAthlify>
      <PhotoViewer photoId="photo-1" label="Foto von Blue Arrow">
        <span>small</span>
      </PhotoViewer>
    </ChakraProviderAthlify>,
  )
  return userEvent.setup()
}

const open = () => screen.getByRole('button', { name: 'Foto von Blue Arrow vergrößern' })

describe('PhotoViewer', () => {
  it('shows the photo large and offers every stored size', async () => {
    const user = renderViewer()

    await user.click(open())

    const image = await screen.findByRole('img', { name: 'Foto von Blue Arrow' })
    expect(image).toHaveAttribute('sizes', '100vw')
    expect(image.getAttribute('srcset')).toContain('?size=2560 2560w')
  })

  it('shows a photo that is not saved yet', async () => {
    render(
      <ChakraProviderAthlify>
        <PhotoViewer photoId={null} previewUrl="blob:chosen" label="Foto von Blue Arrow">
          <span>small</span>
        </PhotoViewer>
      </ChakraProviderAthlify>,
    )

    await userEvent.setup().click(open())

    expect(await screen.findByRole('img', { name: 'Foto von Blue Arrow' })).toHaveAttribute(
      'src',
      'blob:chosen',
    )
  })

  it('closes with the close button', async () => {
    const user = renderViewer()
    await user.click(open())
    const dialog = await screen.findByRole('dialog')

    await user.click(screen.getByRole('button', { name: 'Großansicht schließen' }))

    await waitFor(() => expect(dialog).not.toBeInTheDocument())
  })
})
