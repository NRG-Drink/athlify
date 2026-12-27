import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UpdatePrompt } from '../../app/pwa/UpdatePrompt'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

const serviceWorker = vi.hoisted(() => ({
  needRefresh: false,
  update: vi.fn<(reload?: boolean) => Promise<void>>(),
  onRegisteredSW: undefined as
    ((scriptUrl: string, registration?: ServiceWorkerRegistration) => void) | undefined,
}))

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: ({ onRegisteredSW }: { onRegisteredSW: typeof serviceWorker.onRegisteredSW }) => {
    serviceWorker.onRegisteredSW = onRegisteredSW
    return {
      needRefresh: [serviceWorker.needRefresh, () => {}],
      updateServiceWorker: serviceWorker.update,
    }
  },
}))

const renderPrompt = () =>
  render(
    <ChakraProviderAthlify>
      <UpdatePrompt />
    </ChakraProviderAthlify>,
  )

describe('UpdatePrompt', () => {
  beforeEach(() => {
    serviceWorker.needRefresh = false
    serviceWorker.update.mockReset().mockResolvedValue()
  })

  it('stays silent while the running version is current', () => {
    renderPrompt()

    expect(screen.queryByText('Eine neue Version ist verfügbar.')).not.toBeInTheDocument()
  })

  it('offers the new version and applies it on request only', async () => {
    serviceWorker.needRefresh = true
    renderPrompt()

    expect(await screen.findByText('Eine neue Version ist verfügbar.')).toBeInTheDocument()
    expect(serviceWorker.update).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Neu laden' }))

    expect(serviceWorker.update).toHaveBeenCalledWith(true)
  })

  it('looks for a new version every hour', () => {
    vi.useFakeTimers()
    const registration = { update: vi.fn().mockResolvedValue(undefined) }
    renderPrompt()
    act(() =>
      serviceWorker.onRegisteredSW?.(
        '/sw.js',
        registration as unknown as ServiceWorkerRegistration,
      ),
    )

    act(() => {
      vi.advanceTimersByTime(60 * 60 * 1000)
    })

    expect(registration.update).toHaveBeenCalledTimes(1)
  })
})
