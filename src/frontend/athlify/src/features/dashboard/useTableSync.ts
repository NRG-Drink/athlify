import { useState } from 'react'

/** Scroll offset of a table body in pixels. */
export interface TableScroll {
  top: number
  left: number
}

/** Order, width and visibility of a table's columns, in display order. */
export type TableColumns = ReadonlyArray<{ colId: string; width?: number; hide: boolean }>

/** How a following table applies what the other table changed. */
export interface TableFollower {
  scroll: (scroll: TableScroll) => void
  columns: (columns: TableColumns) => void
}

/** The sorted columns of a table, in sort order. */
export type TableSort = ReadonlyArray<{ colId: string; sort: 'asc' | 'desc' }>

/** Keeps the compared tables at the same scroll position and sort order. */
export interface TableSync {
  /** The shared sort; undefined until a table is sorted by the user. */
  sort: TableSort | undefined
  setSort: (sort: TableSort) => void
  /** Marks the table the user works in; only that table's scrolling is passed on. */
  lead: (tableId: string) => void
  /** Registers how a table applies the other table's changes; returns the unregister function. */
  follow: (tableId: string, follower: TableFollower) => () => void
  publishScroll: (tableId: string, scroll: TableScroll) => void
  /** Passes on columns the user showed, hid, resized, moved or reset. */
  publishColumns: (tableId: string, columns: TableColumns) => void
}

interface ScrollChannel {
  lead: TableSync['lead']
  follow: TableSync['follow']
  publishScroll: TableSync['publishScroll']
  publishColumns: TableSync['publishColumns']
}

function createScrollChannel(): ScrollChannel {
  const followers = new Map<string, TableFollower>()
  const others = (tableId: string) =>
    [...followers].filter(([otherId]) => otherId !== tableId).map(([, follower]) => follower)
  let leader: string | undefined
  return {
    lead: (tableId) => {
      leader = tableId
    },
    follow: (tableId, follower) => {
      followers.set(tableId, follower)
      return () => {
        if (followers.get(tableId) === follower) followers.delete(tableId)
      }
    },
    publishScroll: (tableId, scroll) => {
      if (leader !== tableId) return
      for (const follower of others(tableId)) follower.scroll(scroll)
    },
    publishColumns: (tableId, columns) => {
      for (const follower of others(tableId)) follower.columns(columns)
    },
  }
}

export function useTableSync(): TableSync {
  const [sort, setSort] = useState<TableSort>()
  const [channel] = useState(createScrollChannel)
  return { sort, setSort, ...channel }
}
