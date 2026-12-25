import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { useRememberedSearch } from '../../components/useRememberedSearch'
import { FullScreenBar } from '../../components/view-bar/FullScreenBar'
import { FullScreenButton } from '../../components/view-bar/FullScreenButton'
import { useTableFullScreen } from '../../layouts/useTableFullScreen'
import { mockWideViewport } from '../utils/mockViewport'

const STORAGE_KEY = 'test.search'

function TablePage() {
  useRememberedSearch(STORAGE_KEY)
  const { fullScreen } = useTableFullScreen()
  return (
    <>
      {fullScreen && <FullScreenBar folded={false} onFoldedChange={() => {}} filterCount={2} />}
      <FullScreenButton />
      <input aria-label="Suche" />
    </>
  )
}

function renderAt(entry: string) {
  const router = createMemoryRouter([{ path: '*', element: <TablePage /> }], {
    initialEntries: [entry],
  })
  render(
    <ChakraProviderAthlify>
      <RouterProvider router={router} />
    </ChakraProviderAthlify>,
  )
  return { router, user: userEvent.setup(), search: () => router.state.location.search }
}

const enterButton = () => screen.queryByRole('button', { name: 'Vollbild' })
const exitButton = () => screen.queryByRole('button', { name: 'Vollbild verlassen' })

describe('full screen table view', () => {
  beforeEach(() => window.localStorage.clear())

  it('gets its own URL, which the back button leaves', async () => {
    mockWideViewport()
    const { router, user, search } = renderAt('/events?quick=see')

    await user.click(enterButton()!)
    expect(search()).toBe('?quick=see&fullscreen=1')
    expect(exitButton()).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Filter (2)' })).toBeInTheDocument()

    await router.navigate(-1)
    await waitFor(() => expect(exitButton()).not.toBeInTheDocument())
    expect(search()).toBe('?quick=see')
  })

  it('leaves with the exit button and keeps the filters', async () => {
    const { user, search } = renderAt('/events?quick=see&fullscreen=1')

    await user.click(exitButton()!)

    await waitFor(() => expect(search()).toBe('?quick=see'))
    expect(enterButton()).toBeInTheDocument()
  })

  it('leaves with Escape, but not from a field', async () => {
    const { user, search } = renderAt('/events?fullscreen=1')

    await user.click(screen.getByRole('textbox', { name: 'Suche' }))
    await user.keyboard('{Escape}')
    expect(search()).toBe('?fullscreen=1')

    await user.tab({ shift: true })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(search()).toBe(''))
  })

  it('is not remembered with the filters', async () => {
    renderAt('/events?quick=see&fullscreen=1')

    await waitFor(() => expect(window.localStorage.getItem(STORAGE_KEY)).toBe('quick=see'))
  })

  it('restores the remembered filters into a link that only asks for full screen', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'quick=see')

    const { search } = renderAt('/events?fullscreen=1')

    await waitFor(() => expect(search()).toBe('?quick=see&fullscreen=1'))
  })

  it('exists on the table pages only', () => {
    renderAt('/activities/calendar?fullscreen=1')

    expect(exitButton()).not.toBeInTheDocument()
  })
})
