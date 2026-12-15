import { describe, expect, it } from 'vitest'
import { equipmentAge } from '../../../features/garage/equipmentAge'

describe('equipmentAge', () => {
  it.each([
    ['2024-05-02', { years: 2, months: 7 }],
    ['2025-12-15', { years: 1, months: 0 }],
    ['2026-11-16', { years: 0, months: 0 }],
    ['2027-01-01', { years: 0, months: 0 }],
  ])('counts the full months since %s', (purchased, age) => {
    expect(equipmentAge(purchased, '2026-12-15')).toEqual(age)
  })
})
