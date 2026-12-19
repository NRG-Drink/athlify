import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'

const DRAG_THRESHOLD_PX = 5

interface Press {
  x: number
  scrollLeft: number
}

/**
 * Lets the mouse drag a sideways scrolling element. Touch and pen keep their native scrolling.
 * A press that moves less than the threshold stays a click.
 */
export function useDragToScroll() {
  const press = useRef<Press | null>(null)
  const dragged = useRef(false)
  const [dragging, setDragging] = useState(false)

  const release = () => {
    press.current = null
    setDragging(false)
  }

  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const element = event.currentTarget
      dragged.current = false
      const onScrollbar =
        element.clientHeight > 0 &&
        event.clientY - element.getBoundingClientRect().top > element.clientHeight
      if (event.pointerType !== 'mouse' || event.button !== 0 || onScrollbar) return
      press.current = { x: event.clientX, scrollLeft: element.scrollLeft }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const start = press.current
      if (!start) return
      if (event.buttons !== 1) return release()
      const distance = event.clientX - start.x
      if (!dragged.current) {
        if (Math.abs(distance) < DRAG_THRESHOLD_PX) return
        dragged.current = true
        setDragging(true)
        event.currentTarget.setPointerCapture?.(event.pointerId)
      }
      event.currentTarget.scrollLeft = start.scrollLeft - distance
    },
    onPointerUp: release,
    onPointerCancel: release,
    onClickCapture: (event: MouseEvent) => {
      if (!dragged.current || event.detail === 0) return
      dragged.current = false
      event.preventDefault()
      event.stopPropagation()
    },
    onDragStart: (event: MouseEvent) => event.preventDefault(),
  }

  return { dragging, handlers }
}
