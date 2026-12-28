import type { ColDef, SuppressKeyboardEventParams } from 'ag-grid-community'

/** Keys that every cell editor must leave to the grid: confirm and move, cancel, move. */
export const gridNavigationKeys: ReadonlySet<string> = new Set(['Enter', 'Escape', 'Tab'])

/** Marks a field inside an editor that handles Enter itself, so the grid ignores the key. */
export const ENTER_OWNER_ATTRIBUTE = 'data-editor-owns-enter'

/** Marks a field that handles Enter and Tab itself, because it sets the value before it moves on. */
export const NAVIGATION_OWNER_ATTRIBUTE = 'data-editor-owns-navigation'

const enterOwnerSelector = [
  'textarea',
  'button',
  'a[href]',
  '.ag-rich-select',
  '[aria-expanded="true"]',
].join(',')

/** AG Grid's large text editor: Enter confirms it, Shift+Enter starts a new line. */
const largeTextEditorSelector = '.ag-large-text'

function enterIsOwnedByEditor({ target, shiftKey }: KeyboardEvent) {
  if (!(target instanceof Element)) return false
  if (target.closest(largeTextEditorSelector)) return shiftKey
  return target.closest(enterOwnerSelector) !== null
}

/** Marks the box of an editor with several fields, inside which Tab moves between the fields. */
export const EDITOR_FRAME_ATTRIBUTE = 'data-cell-editor-frame'

const focusableSelector =
  'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'

function enterStaysInField({ key, target }: KeyboardEvent) {
  return key === 'Enter' && target instanceof Element && target.closest(`[${ENTER_OWNER_ATTRIBUTE}]`) !== null
}

function fieldMovesOnItself({ key, target }: KeyboardEvent) {
  return (
    (key === 'Enter' || key === 'Tab') &&
    target instanceof Element &&
    target.closest(`[${NAVIGATION_OWNER_ATTRIBUTE}]`) !== null
  )
}

function tabStaysInEditor(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !(event.target instanceof Element)) return false
  const frame = event.target.closest(`[${EDITOR_FRAME_ATTRIBUTE}]`)
  if (!frame) return false
  const fields = Array.from(frame.querySelectorAll<HTMLElement>(focusableSelector))
  const index = fields.indexOf(event.target as HTMLElement)
  if (index < 0) return false
  return event.shiftKey ? index > 0 : index < fields.length - 1
}

export const focusableControlSelector = focusableSelector

function cellOf(target: EventTarget | null) {
  return target instanceof HTMLElement ? target.closest<HTMLElement>('[role="gridcell"]') : null
}

function controlsOf(cell: HTMLElement) {
  return Array.from(cell.querySelectorAll<HTMLElement>(focusableSelector))
}

function handlesCellControls({ event, editing, column, node }: SuppressKeyboardEventParams) {
  const cell = cellOf(event.target)
  if (editing || !cell) return false
  const controls = controlsOf(cell)
  if (controls.length === 0) return false

  if (event.target === cell) {
    const opensControls =
      (event.key === 'Enter' || event.key === 'F2') && !column.isCellEditable(node)
    if (!opensControls) return false
    if (event.type === 'keydown') {
      event.preventDefault()
      controls[0].focus()
    }
    return true
  }

  if (event.key === 'Escape') {
    if (event.type === 'keydown') {
      event.preventDefault()
      cell.focus()
    }
    return true
  }
  if (event.key !== 'Tab') return false
  const index = controls.indexOf(event.target as HTMLElement)
  return event.shiftKey ? index > 0 : index >= 0 && index < controls.length - 1
}

export function enterMovesToNextEditableCell(params: SuppressKeyboardEventParams): boolean {
  const { event, editing, api } = params
  if (editing && (fieldMovesOnItself(event) || tabStaysInEditor(event) || enterStaysInField(event)))
    return true
  if (handlesCellControls(params)) return true
  const isPlainEnter = event.key === 'Enter' && !event.ctrlKey && !event.altKey && !event.metaKey
  if (!editing || !isPlainEnter || enterIsOwnedByEditor(event)) return false
  if (event.type !== 'keydown') return true

  event.preventDefault()
  const moved = event.shiftKey ? api.tabToPreviousCell(event) : api.tabToNextCell(event)
  if (!moved) api.stopEditing()
  return true
}

/** Column defaults that every grid shares so that editing works the same everywhere. */
export const gridKeyboardColDef: ColDef = { suppressKeyboardEvent: enterMovesToNextEditableCell }

export function keepEditorKeysExceptNavigation(event: { key: string; stopPropagation: () => void }) {
  if (!gridNavigationKeys.has(event.key)) event.stopPropagation()
}
