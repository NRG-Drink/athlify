import { useEffect, useState } from 'react'
import { readStored, writeStored } from '../../../lib/browserStorage'
import type { SavedViewControls } from '../../saved-views/useSavedViews'

/** Where the browser remembers that the view keys are switched off, for all pages. */
const STORAGE_KEY = 'athlify.viewShortcuts.v1'

/** Where a key press belongs to the focused element and not to the views line. */
const KEEPS_KEYS = [
  'input:not([type="checkbox"]):not([type="radio"])',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="menu"]',
  '[role="dialog"]',
  '[role="alertdialog"]',
].join(',')

export const viewKeyAt = (place: number) => (place < 9 ? String(place + 1) : undefined)

/** The shortcut of the view at this place, as `aria-keyshortcuts` names it. */
const SHORTCUT_PREFIX = 'Alt+Shift+'

/** The physical digit key, because Shift changes the typed character with the keyboard layout. */
const DIGIT_CODE = /^Digit([1-9])$/

const isViewPress = (event: KeyboardEvent) =>
  !event.defaultPrevented &&
  !event.repeat &&
  event.altKey &&
  event.shiftKey &&
  !event.ctrlKey &&
  !event.metaKey

const keepsKeys = (target: EventTarget | null) =>
  target instanceof Element && target.closest(KEEPS_KEYS) !== null

export function useViewShortcuts({
  items,
  selectedId,
  status,
  isSaving,
  onApply,
}: SavedViewControls<{ id: string; name: string }>) {
  const [enabled, setEnabled] = useState(
    () => readStored(STORAGE_KEY, 'Could not restore the number key setting.') !== 'off',
  )
  const listening = enabled && status === 'ready' && !isSaving

  useEffect(() => {
    if (!listening) return
    const onKeyDown = (event: KeyboardEvent) => {
      const digit = DIGIT_CODE.exec(event.code)?.[1]
      if (!digit || !isViewPress(event) || keepsKeys(event.target)) return
      const view = items[Number(digit) - 1]
      if (!view || view.id === selectedId) return
      event.preventDefault()
      onApply(view.id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [items, listening, onApply, selectedId])

  return {
    enabled,
    keyOf: (place: number) => {
      const digit = viewKeyAt(place)
      return enabled && digit ? `${SHORTCUT_PREFIX}${digit}` : undefined
    },
    setEnabled: (on: boolean) => {
      setEnabled(on)
      writeStored(STORAGE_KEY, on ? null : 'off', 'Could not save the number key setting.')
    },
  }
}
