import { useLayoutEffect, useRef, useState } from 'react'
import { PAGE_BOTTOM_SPACE } from '../../lib/pageBottomSpace'

/** Smallest height of a grid that fills the viewport; below it the page scrolls. */
const MIN_HEIGHT = '24rem'
/** Space kept under the grid, matching the page's bottom padding. */

/**
 * The height that makes the element end at the bottom of the viewport, whatever stands above it.
 * Attach `ref` to the element; `height` stays undefined while disabled.
 */
export function useViewportFillHeight(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<string>()

  useLayoutEffect(() => {
    const element = ref.current
    if (!enabled || !element) return
    const measure = () => {
      const top = Math.ceil(element.getBoundingClientRect().top + window.scrollY)
      setHeight(`max(${MIN_HEIGHT}, calc(100dvh - ${top}px - ${PAGE_BOTTOM_SPACE}))`)
    }
    measure()
    // The body resizes whenever something above the element appears, folds or wraps.
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [enabled])

  return { ref, height }
}
