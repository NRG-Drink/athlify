import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { OfflineBanner } from '../../app/pwa/OfflineBanner'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

const offlineText = 'Du bist offline. Daten können nicht geladen oder gespeichert werden.'

const setOnline = (online: boolean) =>
  act(() => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
    window.dispatchEvent(new Event(online ? 'online' : 'offline'))
  })

describe('OfflineBanner', () => {
  it('appears while the connection is lost', () => {
    render(
      <ChakraProviderAthlify>
        <OfflineBanner />
      </ChakraProviderAthlify>,
    )
    expect(screen.queryByText(offlineText)).not.toBeInTheDocument()

    setOnline(false)
    expect(screen.getByRole('status')).toHaveTextContent(offlineText)

    setOnline(true)
    expect(screen.queryByText(offlineText)).not.toBeInTheDocument()
  })
})
