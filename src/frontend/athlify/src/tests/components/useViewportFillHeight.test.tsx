import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useViewportFillHeight } from '../../components/ag-grid/useViewportFillHeight'

function Probe({ enabled }: { enabled: boolean }) {
  const { ref, height } = useViewportFillHeight(enabled)
  return (
    <div ref={ref}>
      <output>{height ?? 'fixed'}</output>
    </div>
  )
}

describe('useViewportFillHeight', () => {
  it('ends the element at the bottom of the viewport', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 200 }),
    )
    render(<Probe enabled />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'max(24rem, calc(100dvh - 200px - var(--page-bottom-space, 1rem)))',
    )
  })

  it('leaves the height alone while disabled', () => {
    render(<Probe enabled={false} />)

    expect(screen.getByRole('status')).toHaveTextContent('fixed')
  })
})
