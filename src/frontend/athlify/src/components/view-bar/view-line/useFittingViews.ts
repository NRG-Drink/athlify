import { useLayoutEffect, useRef, useState } from 'react'
import { fittingViews } from './fittingViews'

/** The gap between segments in pixels, which is Chakra spacing 0.5. */
const SEGMENT_GAP = 2

const sameSet = (left: ReadonlySet<number> | null, right: ReadonlySet<number> | null) =>
  left === right ||
  (left !== null &&
    right !== null &&
    left.size === right.size &&
    [...left].every((index) => right.has(index)))

/**
 * Which segments of the views line fit. `container` is the room the line may use, `track` the
 * control inside it and `group` the part of the track that holds one element per view. `shown` is
 * `null` while nothing can be measured, and then every view is shown. `content` must change
 * whenever the width of something in the track can change.
 */
export function useFittingViews(chosen: number, content: string) {
  const container = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const group = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [shown, setShown] = useState<ReadonlySet<number> | null>(null)

  useLayoutEffect(() => {
    const element = container.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWidth(element.clientWidth))
    observer.observe(element)
    setWidth(element.clientWidth)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!track.current || !group.current) return
    const segments = Array.from(group.current.children) as HTMLElement[]
    const widths = segments.map((segment) => segment.offsetWidth)
    const around = track.current.offsetWidth - group.current.offsetWidth
    const next =
      width > 0 && widths.some((segmentWidth) => segmentWidth > 0)
        ? fittingViews(widths, width - around, chosen, SEGMENT_GAP)
        : null
    setShown((current) => (sameSet(current, next) ? current : next))
  }, [chosen, content, width, shown])

  return { container, track, group, shown }
}
