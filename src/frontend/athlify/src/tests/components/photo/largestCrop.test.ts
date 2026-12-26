import { describe, expect, it } from 'vitest'
import { largestCrop } from '../../../components/photo/largestCrop'

describe('largestCrop', () => {
  it('takes the whole box when the ratios match', () => {
    expect(largestCrop(160, 90, 16 / 9)).toEqual({ x: 0, y: 0, width: 160, height: 90 })
  })

  it('centres the selection in a box of another ratio', () => {
    expect(largestCrop(200, 100, 1)).toEqual({ x: 50, y: 0, width: 100, height: 100 })
    expect(largestCrop(100, 200, 1)).toEqual({ x: 0, y: 50, width: 100, height: 100 })
  })
})
