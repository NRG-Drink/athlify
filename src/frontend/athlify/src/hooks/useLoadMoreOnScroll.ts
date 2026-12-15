import { useEffect, useRef } from 'react'

/** How far below the box the next items are asked for. */
const LOAD_AHEAD = '0px 0px 32px 0px'

export function useLoadMoreOnScroll(
  enabled: boolean,
  loaded: number,
  loadMore: () => void,
  eager = false,
) {
  const box = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const load = useRef(loadMore)

  useEffect(() => {
    load.current = loadMore
  })

  useEffect(() => {
    if (enabled && eager) load.current()
  }, [enabled, eager, loaded])

  useEffect(() => {
    const sentinel = end.current
    if (!enabled || eager || !sentinel || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        load.current()
      },
      { root: box.current, rootMargin: LOAD_AHEAD },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [enabled, eager, loaded])

  return { box, end }
}
