import { useEffect, useRef, type RefObject } from 'react'
import { focusableControlSelector } from './gridKeyboard'

interface ControlPosition {
  rowId: string
  colId: string
  index: number
}

function positionOf(target: EventTarget | null): ControlPosition | null {
  if (!(target instanceof HTMLElement)) return null
  const cell = target.closest<HTMLElement>('[role="gridcell"]')
  const rowId = cell?.closest('[row-id]')?.getAttribute('row-id')
  const colId = cell?.getAttribute('col-id')
  if (!cell || cell === target || !rowId || !colId) return null
  const index = Array.from(cell.querySelectorAll(focusableControlSelector)).indexOf(target)
  return index < 0 ? null : { rowId, colId, index }
}

function controlAt(container: HTMLElement, { rowId, colId, index }: ControlPosition) {
  const row = Array.from(container.querySelectorAll('[row-id]')).find(
    (element) => element.getAttribute('row-id') === rowId,
  )
  const cell = row?.querySelector<HTMLElement>(`[col-id="${colId}"]`)
  return cell?.querySelectorAll<HTMLElement>(focusableControlSelector)[index] ?? null
}

/**
 * Gives the focus back to a control inside a cell (a checkbox, a button) after the grid rebuilt its
 * cells because `columnDefs` changed, which destroys the focused control.
 */
export function useRestoreControlFocus(container: RefObject<HTMLElement | null>, columnDefs: unknown) {
  const last = useRef<ControlPosition | null>(null)

  useEffect(() => {
    const element = container.current
    if (!element) return
    const remember = (event: FocusEvent) => {
      last.current = positionOf(event.target)
    }
    const forget = () => {
      last.current = null
    }
    element.addEventListener('focusin', remember)
    document.addEventListener('pointerdown', forget, true)
    return () => {
      element.removeEventListener('focusin', remember)
      document.removeEventListener('pointerdown', forget, true)
    }
  }, [container])

  useEffect(() => {
    const position = last.current
    const element = container.current
    if (!position || !element) return
    const frame = requestAnimationFrame(() => {
      if (document.activeElement && document.activeElement !== document.body) return
      controlAt(element, position)?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [container, columnDefs])
}
