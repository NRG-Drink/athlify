import { describe, expect, it } from 'vitest'
import {
  defaultDateRange,
  parseAggregation,
  parseDateRange,
  parsePeriod,
  periodRange,
  validateDateRange,
} from '../../lib/period'

describe('parsePeriod', () => {
  it('accepts the known periods', () => {
    expect(parsePeriod('42d', 'ytd')).toBe('42d')
    expect(parsePeriod('ytd', '42d')).toBe('ytd')
    expect(parsePeriod('fullYear', '42d')).toBe('fullYear')
    expect(parsePeriod('all', '42d')).toBe('all')
  })

  describe('parseAggregation', () => {
    it('accepts supported values and defaults invalid input to daily detail', () => {
      expect(parseAggregation('none')).toBe('none')
      expect(parseAggregation('day')).toBe('day')
      expect(parseAggregation('week')).toBe('week')
      expect(parseAggregation('month')).toBe('month')
      expect(parseAggregation('year')).toBe('year')
      expect(parseAggregation(null)).toBe('day')
      expect(parseAggregation('hour')).toBe('day')
    })
  })

  it('falls back for unknown or missing values', () => {
    expect(parsePeriod('bogus', '42d')).toBe('42d')
    expect(parsePeriod('3m', '42d')).toBe('42d')
    expect(parsePeriod(null, 'ytd')).toBe('ytd')
  })
})

describe('periodRange', () => {
  const now = new Date(2026, 9, 3, 15, 30)

  it('covers the last 42 days, both ends included', () => {
    expect(periodRange('42d', now)).toEqual({ from: '2026-08-23', to: '2026-10-03' })
  })

  it('covers this year to date, its halves and the whole year', () => {
    expect(periodRange('ytd', now)).toEqual({ from: '2026-01-01', to: '2026-10-03' })
    expect(periodRange('firstHalf', now)).toEqual({ from: '2026-01-01', to: '2026-06-30' })
    expect(periodRange('secondHalf', now)).toEqual({ from: '2026-07-01', to: '2026-12-31' })
    expect(periodRange('fullYear', now)).toEqual({ from: '2026-01-01', to: '2026-12-31' })
    expect(periodRange('all', now)).toEqual({ from: '1900-01-01', to: '2026-10-03' })
  })

  describe('date ranges', () => {
    const today = new Date(2026, 9, 3, 15, 30)

    it('defaults to the last 42 days', () => {
      expect(defaultDateRange(today)).toEqual({ from: '2026-08-23', to: '2026-10-03' })
    })

    it('accepts valid inclusive ISO dates', () => {
      expect(validateDateRange('2026-10-03', '2026-10-03')).toEqual({
        valid: true,
        range: { from: '2026-10-03', to: '2026-10-03' },
      })
    })

    it('rejects malformed, impossible and reversed dates', () => {
      expect(validateDateRange('2026-02-30', '2026-03-01')).toEqual({
        valid: false,
        error: 'invalidDate',
      })
      expect(validateDateRange('2026-10-04', '2026-10-03')).toEqual({
        valid: false,
        error: 'fromAfterTo',
      })
    })

    it('parses explicit dates and maps legacy periods', () => {
      const fallback = defaultDateRange(today)
      expect(parseDateRange('2026-01-01', '2026-02-01', fallback, today)).toEqual({
        from: '2026-01-01',
        to: '2026-02-01',
      })
      expect(parseDateRange(null, null, fallback, today, 'secondHalf')).toEqual({
        from: '2026-07-01',
        to: '2026-12-31',
      })
    })
  })
})

describe('relative date ranges', () => {
  const now = new Date(2026, 9, 10, 15)

  it('resolves relative bounds to absolute dates', () => {
    expect(validateDateRange('now-6d/d', 'now/d', now)).toEqual({
      valid: true,
      range: { from: '2026-10-04', to: '2026-10-10' },
    })
    expect(parseDateRange('now-1M/M', 'now', defaultDateRange(now), now)).toEqual({
      from: '2026-09-01',
      to: '2026-10-10',
    })
  })

  it('rejects an invalid or reversed relative range', () => {
    expect(validateDateRange('now-3x', 'now', now)).toEqual({ valid: false, error: 'invalidDate' })
    expect(validateDateRange('now+2d', 'now', now)).toEqual({ valid: false, error: 'fromAfterTo' })
  })
})
