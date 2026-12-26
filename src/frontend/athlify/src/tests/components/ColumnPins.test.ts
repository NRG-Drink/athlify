import { describe, expect, it } from 'vitest'
import {
  pinLeavesRoomToScroll,
  withColumnPinned,
  type GridColumnState,
} from '../../components/ag-grid/useGridColumnPreferences'

const columns: GridColumnState[] = [
  { colId: 'date', width: 200, pinned: 'left' },
  { colId: 'name', width: 300 },
  { colId: 'type', width: 100 },
  { colId: 'tags', width: 500, hide: true, pinned: 'right' },
]

describe('column pins', () => {
  it('pins one column to a side and unpins it again', () => {
    const pinned = withColumnPinned(columns, 'type', 'right')
    expect(pinned[2]).toEqual({ colId: 'type', width: 100, pinned: 'right' })
    expect(withColumnPinned(pinned, 'type', null)[2].pinned).toBeNull()
  })

  it('keeps a third of the grid free to scroll', () => {
    expect(pinLeavesRoomToScroll(columns, 'type', 600)).toBe(true)
    expect(pinLeavesRoomToScroll(columns, 'name', 600)).toBe(false)
  })

  it('always lets a pinned column change sides, and allows any pin in a grid of unknown width', () => {
    expect(pinLeavesRoomToScroll(columns, 'date', 100)).toBe(true)
    expect(pinLeavesRoomToScroll(columns, 'name', 0)).toBe(true)
  })
})
