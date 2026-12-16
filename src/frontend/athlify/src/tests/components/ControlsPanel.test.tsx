import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ControlsPanel, type ControlsPanelProps } from '../../components/ControlsPanel'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { mockPhoneViewport } from '../utils/mockPhoneViewport'

function renderPanel(props: Partial<ControlsPanelProps> = {}) {
  const user = userEvent.setup()
  render(
    <ChakraProviderAthlify>
      <ControlsPanel title="Ansichten & Filter" {...props}>
        <p>Inhalt</p>
      </ControlsPanel>
    </ChakraProviderAthlify>,
  )
  return { user, toggle: () => screen.getByRole('button', { name: /Ansichten & Filter/ }) }
}

describe('ControlsPanel', () => {
  it('opens and closes from its heading', async () => {
    const { user, toggle } = renderPanel()
    expect(toggle()).toHaveAttribute('aria-expanded', 'true')

    await user.click(toggle())

    await waitFor(() => expect(toggle()).toHaveAttribute('aria-expanded', 'false'))
  })

  it('follows a controlled open state and reports the change', async () => {
    const onOpenChange = vi.fn()
    const { user, toggle } = renderPanel({ open: false, onOpenChange })

    await user.click(toggle())

    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(toggle()).toHaveAttribute('aria-expanded', 'false')
  })

  it('starts open on a wide screen while the user has not chosen', () => {
    const { toggle } = renderPanel({ open: null })
    expect(toggle()).toHaveAttribute('aria-expanded', 'true')
  })

  it.each([{}, { open: null }])('starts folded on a phone without a choice (%o)', (props) => {
    mockPhoneViewport()
    const { toggle } = renderPanel(props)
    expect(toggle()).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps the choice of the user on a phone', () => {
    mockPhoneViewport()
    const { toggle } = renderPanel({ open: true })
    expect(toggle()).toHaveAttribute('aria-expanded', 'true')
  })

  it('reports the opposite of the start state when an unchosen panel is used', async () => {
    mockPhoneViewport()
    const onOpenChange = vi.fn()
    const { user, toggle } = renderPanel({ open: null, onOpenChange })

    await user.click(toggle())

    expect(onOpenChange).toHaveBeenCalledWith(true)
    await waitFor(() => expect(toggle()).toHaveAttribute('aria-expanded', 'true'))
  })

  it('shows the summary only while folded', async () => {
    mockPhoneViewport()
    const { user, toggle } = renderPanel({ summary: '2 Filter aktiv' })
    expect(screen.getByText('2 Filter aktiv')).toBeInTheDocument()

    await user.click(toggle())

    await waitFor(() => expect(screen.queryByText('2 Filter aktiv')).not.toBeInTheDocument())
  })

  it('shows no summary by default', () => {
    renderPanel({ open: false })
    expect(screen.queryByText(/Filter aktiv/)).not.toBeInTheDocument()
  })
})
