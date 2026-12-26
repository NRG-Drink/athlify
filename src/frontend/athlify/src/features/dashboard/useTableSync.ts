import { useState } from 'react'

/** Scroll offset of a table body in pixels. */
export interface TableScroll {
  top: number
  left: number
}

/** Keeps the compared tables at the same scroll position. */
export interface TableSync {
  /** Marks the table the user works in; only that table's scrolling is passed on. */
  lead: (tableId: string) => void
  /** Registers how a table scrolls along; returns the unregister function. */
  follow: (tableId: string, scrollTo: (scroll: TableScroll) => void) => () => void
  publishScroll: (tableId: string, scroll: TableScroll) => void
}

function createScrollChannel(): TableSync {
  const followers = new Map<string, (scroll: TableScroll) => void>()
  let leader: string | undefined
  return {
    lead: (tableId) => {
      leader = tableId
    },
    follow: (tableId, scrollTo) => {
      followers.set(tableId, scrollTo)
      return () => {
        if (followers.get(tableId) === scrollTo) followers.delete(tableId)
      }
    },
    publishScroll: (tableId, scroll) => {
      if (leader !== tableId) return
      for (const [otherId, scrollTo] of followers) {
        if (otherId !== tableId) scrollTo(scroll)
      }
    },
  }
}

export function useTableSync(): TableSync {
  const [channel] = useState(createScrollChannel)
  return channel
}
