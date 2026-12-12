import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ControlsPanel, type ControlsPanelProps } from '../../components/ControlsPanel'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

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
    const { user, toggle } = renderPanel({ defaultOpen: true })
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

  it('shows the summary only when one is given', () => {
    renderPanel({ summary: '2 Filter aktiv' })
    expect(screen.getByText('2 Filter aktiv')).toBeInTheDocument()
  })

  it('shows no summary by default', () => {
    renderPanel()
    expect(screen.queryByText(/Filter aktiv/)).not.toBeInTheDocument()
  })
})
