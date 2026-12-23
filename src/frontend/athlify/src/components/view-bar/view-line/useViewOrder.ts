import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

/** How close to the edge of the list, in pixels, a dragged row scrolls it. */
const SCROLL_EDGE = 24
/** How many pixels one pointer move scrolls the list near its edge. */
const SCROLL_STEP = 8

const movedTo = (ids: readonly string[], id: string, place: number) => {
  const next = ids.filter((other) => other !== id)
  next.splice(place, 0, id)
  return next
}

function placeAt(list: HTMLElement, id: string, clientY: number) {
  return Array.from(list.querySelectorAll<HTMLElement>('[data-view-row]'))
    .filter((row) => row.dataset.viewRow !== id)
    .filter((row) => {
      const { top, height } = row.getBoundingClientRect()
      return clientY > top + height / 2
    }).length
}

function scrollNearEdge(list: HTMLElement, clientY: number) {
  const { top, bottom } = list.getBoundingClientRect()
  if (clientY < top + SCROLL_EDGE) list.scrollTop -= SCROLL_STEP
  else if (clientY > bottom - SCROLL_EDGE) list.scrollTop += SCROLL_STEP
}

/**
 * The order of the rows in the view list. A row is moved by dragging its handle, with mouse or
 * finger, or with the arrow keys on the handle. `ids` is the order to show, which follows a drag
 * before it is stored.
 */
export function useViewOrder(
  items: readonly { id: string }[],
  onReorder: (ids: string[]) => Promise<boolean>,
) {
  const list = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ id: string; ids: string[] } | null>(null)
  const listeners = useRef<AbortController | null>(null)
  const movedByKey = useRef<string | null>(null)
  const storedIds = items.map(({ id }) => id)

  useEffect(() => () => listeners.current?.abort(), [])

  // Moving a row in the document takes the focus from its handle.
  useLayoutEffect(() => {
    if (movedByKey.current === null) return
    list.current?.querySelector<HTMLElement>(`[data-view-handle="${movedByKey.current}"]`)?.focus()
    movedByKey.current = null
  })

  const onKeyDown = (id: string, event: KeyboardEvent) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (step === undefined) return
    event.preventDefault()
    const place = storedIds.indexOf(id) + step
    if (place < 0 || place >= storedIds.length) return
    movedByKey.current = id
    void onReorder(movedTo(storedIds, id, place))
  }

  const onPointerDown = (id: string, event: ReactPointerEvent) => {
    if (event.button !== 0) return
    event.preventDefault()
    listeners.current?.abort()
    const controller = new AbortController()
    listeners.current = controller
    const { signal } = controller
    let ids = storedIds
    setDrag({ id, ids })

    const move = ({ clientY }: PointerEvent) => {
      if (!list.current) return
      scrollNearEdge(list.current, clientY)
      ids = movedTo(ids, id, placeAt(list.current, id, clientY))
      setDrag({ id, ids })
    }
    const end = ({ type }: PointerEvent) => {
      controller.abort()
      setDrag(null)
      if (type === 'pointerup' && ids.join() !== storedIds.join()) void onReorder(ids)
    }
    window.addEventListener('pointermove', move, { signal })
    window.addEventListener('pointerup', end, { signal })
    window.addEventListener('pointercancel', end, { signal })
  }

  return {
    list,
    ids: drag?.ids ?? storedIds,
    draggedId: drag?.id ?? null,
    onKeyDown,
    onPointerDown,
  }
}
