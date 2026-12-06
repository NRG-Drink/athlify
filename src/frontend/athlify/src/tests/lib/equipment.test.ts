import { describe, expect, it } from 'vitest'
import { isDeactivated, bikeLabel } from '../../lib/equipment'

describe('bikeLabel', () => {
  it('prefers the nickname', () => {
    expect(bikeLabel({ brand: 'Canyon', model: 'Grail', nickname: 'Gravi' })).toBe('Gravi')
  })

  it('falls back to brand and model', () => {
    expect(bikeLabel({ brand: 'Canyon', model: 'Grail', nickname: null })).toBe('Canyon Grail')
    expect(bikeLabel({ brand: 'Canyon', model: 'Grail' })).toBe('Canyon Grail')
  })
})

describe('isDeactivated', () => {
  it('counts from the deactivation date on', () => {
    expect(isDeactivated({ deactivationDate: '2026-03-01' }, '2026-02-28')).toBe(false)
    expect(isDeactivated({ deactivationDate: '2026-03-01' }, '2026-03-01')).toBe(true)
    expect(isDeactivated({ deactivationDate: null }, '2026-03-01')).toBe(false)
  })
})
