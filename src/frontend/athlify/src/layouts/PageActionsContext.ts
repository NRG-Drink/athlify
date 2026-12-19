import { createContext } from 'react'

/** Where page actions appear: beside the view chips or in the phone header, or as the primary action. */
export type PageActionSlot = 'header' | 'primary'

export interface PageActionsRegistry {
  /** The mounted target of each slot; null while the current layout has none. */
  targets: Readonly<Partial<Record<PageActionSlot, HTMLElement | null>>>
  register: (slot: PageActionSlot, element: HTMLElement | null) => void
}

export const PageActionsContext = createContext<PageActionsRegistry | null>(null)
