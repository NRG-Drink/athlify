import { createContext } from 'react'

/** Where page actions appear: at the end of the views line, of the filter line, or last on it. */
export type PageActionSlot = 'view' | 'header' | 'primary'

export interface PageActionsRegistry {
  /** The mounted target of each slot; null while the current layout has none. */
  targets: Readonly<Partial<Record<PageActionSlot, HTMLElement | null>>>
  register: (slot: PageActionSlot, element: HTMLElement | null) => void
}

export const PageActionsContext = createContext<PageActionsRegistry | null>(null)
