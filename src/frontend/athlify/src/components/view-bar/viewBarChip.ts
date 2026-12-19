import type { ReactNode } from 'react'

/** What one chip of the view bar shows and edits. */
export interface ViewBarChip {
  /** The current setting in a few words, shown on the chip. */
  value: string
  /** Whether the setting differs from the default, so the chip is highlighted. */
  isSet: boolean
  /** The controls in the chip's popover or sheet. */
  content: (close: () => void) => ReactNode
}
