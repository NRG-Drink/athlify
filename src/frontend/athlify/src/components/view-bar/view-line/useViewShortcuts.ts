import { useEffect, useState } from 'react'
import { readStored, writeStored } from '../../../lib/browserStorage'
import type { SavedViewControls } from '../../saved-views/useSavedViews'

/** Where the browser remembers that the number keys are switched off, for all pages. */
const STORAGE_KEY = 'athlify.viewShortcuts.v1'

/** Where a typed digit belongs to the focused element and not to the views line. */
const KEEPS_DIGITS = [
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
  '[role="grid"]',
  '[role="treegrid"]',
  '.ag-root-wrapper',
].join(',')

export const viewKeyAt = (place: number) => (place < 9 ? String(place + 1) : undefined)

const isPlainPress = (event: KeyboardEvent) =>
  !event.defaultPrevented && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey

const keepsDigits = (target: EventTarget | null) =>
  target instanceof Element && target.closest(KEEPS_DIGITS) !== null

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
      if (!/^[1-9]$/.test(event.key) || !isPlainPress(event) || keepsDigits(event.target)) return
      const view = items[Number(event.key) - 1]
      if (!view || view.id === selectedId) return
      event.preventDefault()
      onApply(view.id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [items, listening, onApply, selectedId])

  return {
    enabled,
    keyOf: (place: number) => (enabled ? viewKeyAt(place) : undefined),
    setEnabled: (on: boolean) => {
      setEnabled(on)
      writeStored(STORAGE_KEY, on ? null : 'off', 'Could not save the number key setting.')
    },
  }
}
