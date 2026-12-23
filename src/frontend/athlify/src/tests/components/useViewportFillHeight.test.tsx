import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useViewportFillHeight } from '../../components/ag-grid/useViewportFillHeight'

function Probe({ enabled }: { enabled: boolean }) {
  const { ref, height } = useViewportFillHeight(enabled)
  return (
    <div ref={ref}>
      <output>{height ?? 'fixed'}</output>
    </div>
  )
}

function captureResizeObservers() {
  const observed = new Map<Element, () => void>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private readonly onResize: () => void

      constructor(onResize: () => void) {
        this.onResize = onResize
      }

      observe(target: Element) {
        observed.set(target, this.onResize)
      }

      disconnect() {}
    },
  )
  return (target: Element) => act(() => observed.get(target)?.())
}

describe('useViewportFillHeight', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('ends the element at the bottom of the viewport', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 200 }),
    )
    render(<Probe enabled />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'max(24rem, calc(100dvh - 200px - var(--page-bottom-space, 1rem)))',
    )
  })

  it('grows again when the page content above the element shrinks', () => {
    const resize = captureResizeObservers()
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(DOMRect.fromRect({ y: 200 }))
    render(
      <main>
        <Probe enabled />
      </main>,
    )

    rect.mockReturnValue(DOMRect.fromRect({ y: 160 }))
    resize(screen.getByRole('main'))

    expect(screen.getByRole('status')).toHaveTextContent('100dvh - 160px')
  })

  it('leaves the height alone while disabled', () => {
    render(<Probe enabled={false} />)

    expect(screen.getByRole('status')).toHaveTextContent('fixed')
  })
})
