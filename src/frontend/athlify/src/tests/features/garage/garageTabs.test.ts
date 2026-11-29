import { describe, expect, it } from 'vitest'
import { parseGarageTab } from '../../../features/garage/garageTabs'

describe('parseGarageTab', () => {
  it('reads a known tab', () => {
    expect(parseGarageTab('bicycles')).toBe('bicycles')
    expect(parseGarageTab('gadgets')).toBe('gadgets')
  })

  it('falls back to the bicycles for a missing or unknown value', () => {
    expect(parseGarageTab(null)).toBe('bicycles')
    expect(parseGarageTab('')).toBe('bicycles')
    expect(parseGarageTab('Gadgets')).toBe('bicycles')
  })
})
