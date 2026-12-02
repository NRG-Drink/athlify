import { describe, expect, it } from 'vitest'
import { vehicleLabel } from '../../lib/equipment'

describe('vehicleLabel', () => {
  it('prefers the nickname', () => {
    expect(vehicleLabel({ brand: 'Canyon', model: 'Grail', nickname: 'Gravi' })).toBe('Gravi')
  })

  it('falls back to brand and model', () => {
    expect(vehicleLabel({ brand: 'Canyon', model: 'Grail', nickname: null })).toBe('Canyon Grail')
    expect(vehicleLabel({ brand: 'Canyon', model: 'Grail' })).toBe('Canyon Grail')
  })
})
