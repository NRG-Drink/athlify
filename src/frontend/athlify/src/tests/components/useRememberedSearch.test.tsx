import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { useRememberedSearch } from '../../components/useRememberedSearch'

const key = 'test.search.v1'

function renderAt(url: string) {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        Component: function Probe() {
          useRememberedSearch(key)
          return <span>{useLocation().search}</span>
        },
      },
    ],
    { initialEntries: [url] },
  )
  const wrapper = ({ children }: { children?: ReactNode }) => (
    <>
      <RouterProvider router={router} />
      {children}
    </>
  )
  renderHook(() => null, { wrapper })
  return router
}

afterEach(() => localStorage.clear())

describe('useRememberedSearch', () => {
  it('remembers the filters of the URL', async () => {
    renderAt('/page?q=ride')
    await Promise.resolve()
    expect(localStorage.getItem(key)).toBe('q=ride')
  })

  it('restores the remembered filters on an empty URL', async () => {
    localStorage.setItem(key, 'q=ride')
    const router = renderAt('/page')
    await Promise.resolve()
    await Promise.resolve()
    expect(router.state.location.search).toBe('?q=ride')
  })

  it('keeps the parameters of a link over the remembered ones', async () => {
    localStorage.setItem(key, 'q=ride')
    const router = renderAt('/page?q=run')
    await Promise.resolve()
    expect(router.state.location.search).toBe('?q=run')
    expect(localStorage.getItem(key)).toBe('q=run')
  })
})
