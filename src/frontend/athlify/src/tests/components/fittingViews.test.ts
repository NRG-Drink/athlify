import { describe, expect, it } from 'vitest'
import { fittingViews } from '../../components/view-bar/view-line/fittingViews'

const shown = (widths: number[], available: number, chosen: number, gap = 0) =>
  [...fittingViews(widths, available, chosen, gap)].sort((a, b) => a - b)

describe('fittingViews', () => {
  it('takes views in their order while they fit', () => {
    expect(shown([50, 50, 50], 100, -1)).toEqual([0, 1])
    expect(shown([50, 50, 50], 150, -1)).toEqual([0, 1, 2])
  })

  it('keeps the chosen view and gives up a place of an earlier one', () => {
    expect(shown([50, 50, 50, 50], 100, 3)).toEqual([0, 3])
  })

  it('counts the gaps', () => {
    expect(shown([50, 50], 100, -1, 2)).toEqual([0])
    expect(shown([50, 50], 102, -1, 2)).toEqual([0, 1])
  })

  it('shows one view however narrow the line is', () => {
    expect(shown([50, 50], 10, -1)).toEqual([0])
    expect(shown([50, 50], 10, 1)).toEqual([1])
  })

  it('shows nothing when there are no views', () => {
    expect(shown([], 100, -1)).toEqual([])
  })
})
