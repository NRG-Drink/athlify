import { describe, expect, it } from 'vitest'
import {
  clampTableWidth,
  parseDashboardPreferences,
} from '../../../features/dashboard/dashboardPreferences'

const tableWidthOf = (stored: unknown) =>
  parseDashboardPreferences(JSON.stringify({ tableWidth: stored })).tableWidth

describe('dashboard table width preference', () => {
  it('defaults to 40 percent', () => {
    expect(parseDashboardPreferences(null).tableWidth).toBe(40)
    expect(tableWidthOf(undefined)).toBe(40)
  })

  it('keeps a stored width inside the allowed range', () => {
    expect(tableWidthOf(55)).toBe(55)
    expect(tableWidthOf(10)).toBe(25)
    expect(tableWidthOf(95)).toBe(70)
  })

  it('ignores a width that is not a finite number', () => {
    expect(tableWidthOf('60')).toBe(40)
    expect(tableWidthOf(null)).toBe(40)
  })

  it('rounds and clamps a width set by the divider', () => {
    expect(clampTableWidth(47.6)).toBe(48)
    expect(clampTableWidth(-5)).toBe(25)
    expect(clampTableWidth(100)).toBe(70)
  })
})
