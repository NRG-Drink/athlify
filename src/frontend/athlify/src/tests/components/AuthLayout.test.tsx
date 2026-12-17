import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AuthLayout, AuthPending } from '../../components/AuthLayout'
import { authBackgrounds, pickAuthBackground } from '../../components/authBackground'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

describe('AuthLayout background', () => {
  test('shows a decorative photo with a phone source behind the panel', () => {
    const { container } = render(
      <ChakraProviderAthlify>
        <AuthLayout>
          <p>Panel content</p>
        </AuthLayout>
      </ChakraProviderAthlify>,
    )
    const picture = container.querySelector('picture')
    const image = picture?.querySelector('img')
    const phoneSource = picture?.querySelector('source')

    expect(picture).toHaveAttribute('aria-hidden', 'true')
    expect(image).toHaveAttribute('alt', '')
    expect(authBackgrounds.map((entry) => entry.desktop)).toContain(image?.getAttribute('src'))
    expect(authBackgrounds.map((entry) => entry.phone)).toContain(phoneSource?.getAttribute('srcset'))
    expect(container.querySelector('[data-auth-scrim]')).toBeInTheDocument()
    expect(screen.getByText('Panel content')).toBeVisible()
  })

  test('the pending state shows the same frame', () => {
    const { container } = render(
      <ChakraProviderAthlify>
        <AuthPending />
      </ChakraProviderAthlify>,
    )
    expect(container.querySelector('picture img')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  test('picks each photo and keeps desktop and phone sizes together', () => {
    expect(pickAuthBackground(() => 0)).toBe(authBackgrounds[0])
    expect(pickAuthBackground(() => 0.99)).toBe(authBackgrounds[1])
    for (const entry of authBackgrounds) {
      expect(entry.desktop).not.toBe(entry.phone)
    }
  })
})
