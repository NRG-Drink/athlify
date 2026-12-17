import { useCallback, useEffect, useRef, type PointerEvent } from 'react'

/** Milliseconds a finger has to rest on an element before its tooltip opens. */
export const LONG_PRESS_MS = 500

/** Pointer handlers that call `onLongPress` once a finger has rested on the element long enough. */
export function useLongPress(onLongPress: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = undefined
  }, [])

  useEffect(() => cancel, [cancel])

  const onPointerDown = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return
      cancel()
      timer.current = setTimeout(onLongPress, LONG_PRESS_MS)
    },
    [cancel, onLongPress],
  )

  return { onPointerDown, onPointerUp: cancel, onPointerCancel: cancel, onPointerMove: cancel }
}
