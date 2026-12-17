import { describe, expect, it } from 'vitest'
import { system } from '../../theme'
import { brand } from '../../theme/palette'
import faviconSvg from '../../../public/favicon.svg?raw'

describe('theme system', () => {
  it('keeps Chakra default semantic tokens that the theme does not override', () => {
    expect(system.token('colors.bg.emphasized')).toBeDefined()
    expect(system.token('colors.fg.inverted')).toBeDefined()
  })

  it('defines the brand color palette used by colorPalette="brand"', () => {
    for (const key of ['solid', 'contrast', 'fg', 'subtle', 'muted', 'emphasized', 'focusRing']) {
      expect(system.token(`colors.brand.${key}`)).toBeDefined()
    }
  })

  it('builds the volt gradient from all three favicon stops', () => {
    const volt = system.token('gradients.volt')
    for (const stop of [brand[400], brand[600], brand[900]]) {
      expect(volt).toContain(stop)
    }
  })
})

describe('brand palette source', () => {
  describe('brand palette', () => {
    it('uses the three gradient stops of the favicon', () => {
      const stops = [...faviconSvg.matchAll(/stop-color="(#[0-9a-fA-F]{6})"/g)].map((m) =>
        m[1].toUpperCase(),
      )

      expect(stops).toEqual([brand[400], brand[600], brand[900]])
    })
  })
})
