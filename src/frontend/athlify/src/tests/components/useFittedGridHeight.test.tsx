import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFittedGridHeight } from '../../components/ag-grid/useFittedGridHeight'

type Sizes = { grid: number; clientHeight: number; scrollHeight: number }

function stubLayout({ grid, clientHeight, scrollHeight }: Sizes) {
  const sizeOf = (element: HTMLElement) => ({
    offsetHeight: element.dataset.testid === 'grid' ? grid : 0,
    clientHeight: element.dataset.testid === 'container' ? clientHeight : 0,
    scrollHeight: element.dataset.testid === 'container' ? scrollHeight : 0,
  })
  for (const name of ['offsetHeight', 'clientHeight', 'scrollHeight'] as const) {
    vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) {
      return sizeOf(this)[name]
    })
  }
}

function Probe() {
  const { containerRef, gridRef, fixedHeight } = useFittedGridHeight('rows')
  return (
    <div ref={containerRef} data-testid="container">
      <p>text</p>
      <div ref={gridRef} data-testid="grid" />
      <output>{fixedHeight === null ? 'auto' : fixedHeight}</output>
    </div>
  )
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('useFittedGridHeight', () => {
  it('keeps the automatic height while the grid fits', () => {
    stubLayout({ grid: 300, clientHeight: 500, scrollHeight: 400 })
    render(<Probe />)

    expect(screen.getByRole('status')).toHaveTextContent('auto')
  })

  it('fixes the grid to the space that is left when its rows do not fit', () => {
    stubLayout({ grid: 800, clientHeight: 500, scrollHeight: 900 })
    render(<Probe />)

    expect(screen.getByRole('status')).toHaveTextContent('400')
  })
})
