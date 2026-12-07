import { describe, expect, it } from 'vitest'
import { tagColorPalette } from '../../lib/tagColors'

describe('tagColorPalette', () => {
  it('gives the same tag the same palette', () => {
    expect(tagColorPalette('VGFnOjE=')).toBe(tagColorPalette('VGFnOjE='))
  })

  it('spreads different tags over several palettes', () => {
    const palettes = new Set(Array.from({ length: 20 }, (_, index) => tagColorPalette(`tag-${index}`)))
    expect(palettes.size).toBeGreaterThan(3)
  })
})

describe('a chosen tag colour', () => {
  it('wins over the automatic one', () => {
    expect(tagColorPalette('VGFnOjE=', 'TEAL')).toBe('teal')
  })
})
