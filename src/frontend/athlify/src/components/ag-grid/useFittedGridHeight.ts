import { useLayoutEffect, useRef, useState } from 'react'

/**
 * Sizes a grid to its rows (`domLayout="autoHeight"`) until the rows no longer fit into the scrolling
 * container, then fixes the grid to the space that is left, so the grid scrolls and not the container.
 * `fitKey` changes when the rows or the available space change and measures again; so does a window resize.
 * Attach `containerRef` to the scrolling container and `gridRef` to the element around the grid.
 */
export function useFittedGridHeight(fitKey: string) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const [fitted, setFitted] = useState<{ key: string; height: number } | null>(null)
  const [resizes, setResizes] = useState(0)
  const key = `${fitKey}:${resizes}`
  const fixedHeight = fitted?.key === key ? fitted.height : null

  useLayoutEffect(() => {
    const onResize = () => setResizes((count) => count + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useLayoutEffect(() => {
    const container = containerRef.current
    const grid = gridRef.current
    if (!container || !grid || fixedHeight !== null) return

    const measure = () => {
      const natural = grid.offsetHeight
      const others = container.scrollHeight - natural
      const available = container.clientHeight - others
      if (available > 0 && natural > available + 1) setFitted({ key, height: available })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(grid)
    return () => observer.disconnect()
  }, [fixedHeight, key])

  return { containerRef, gridRef, fixedHeight }
}
