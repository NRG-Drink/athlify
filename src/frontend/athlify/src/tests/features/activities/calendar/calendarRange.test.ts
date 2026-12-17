import { describe, expect, it } from 'vitest'
import {
  firstWeekOfMonth,
  parseMonth,
  shiftWeekKey,
  weekStartKey,
  weeksBetween,
  weeksFrom,
} from '../../../../features/activities/calendar/calendarRange'

describe('calendarRange', () => {
  it('finds the Monday of a week, also on a Sunday and across a year boundary', () => {
    expect(weekStartKey(new Date(2026, 10, 26))).toBe('2026-11-23')
    expect(weekStartKey(new Date(2026, 10, 29))).toBe('2026-11-23')
    expect(weekStartKey(new Date(2027, 0, 1))).toBe('2026-12-28')
  })

  it('builds whole weeks, Monday first', () => {
    const weeks = weeksFrom('2026-12-28', 2)
    expect(weeks.map((week) => week.key)).toEqual(['2026-12-28', '2027-01-04'])
    expect(weeks[0].days.map((day) => day.key)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ])
  })

  it('shifts and counts weeks', () => {
    expect(shiftWeekKey('2026-11-23', -8)).toBe('2026-09-28')
    expect(shiftWeekKey('2026-12-28', 1)).toBe('2027-01-04')
    expect(weeksBetween('2026-09-28', '2026-11-23')).toBe(8)
  })

  it('reads a month and falls back to the current month for invalid input', () => {
    const now = new Date(2026, 10, 26)
    expect(parseMonth('2026-02', now)).toEqual({ year: 2026, month: 1 })
    expect(parseMonth('2026-13', now)).toEqual({ year: 2026, month: 10 })
    expect(parseMonth(null, now)).toEqual({ year: 2026, month: 10 })
  })

  it('starts a month at the week of its first Thursday', () => {
    expect(firstWeekOfMonth(2026, 10)).toBe('2026-11-02')
    expect(firstWeekOfMonth(2026, 11)).toBe('2026-11-30')
    expect(firstWeekOfMonth(2026, 0)).toBe('2025-12-29')
  })
})
