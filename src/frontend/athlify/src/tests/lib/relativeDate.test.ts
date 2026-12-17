import { describe, expect, it } from 'vitest'
import { localDateKey, resolveDateKey } from '../../lib/period'
import { isRelativeDate, parseRelativeDate, resolveRelativeDate } from '../../lib/relativeDate'

const now = new Date(2026, 2, 31, 15, 42, 10, 500)

const resolve = (expression: string, at = now) => resolveRelativeDate(expression, at)!

describe('parseRelativeDate', () => {
  it('parses now, offsets and rounding', () => {
    expect(parseRelativeDate('now')).toEqual({ amount: 0, unit: 'd', round: undefined })
    expect(parseRelativeDate('now-3d')).toEqual({ amount: -3, unit: 'd', round: undefined })
    expect(parseRelativeDate('now+2w/M')).toEqual({ amount: 2, unit: 'w', round: 'M' })
    expect(parseRelativeDate(' now/d ')).toEqual({ amount: 0, unit: 'd', round: 'd' })
  })

  it.each(['', 'now-', 'now-d', 'now-3', 'now-3x', 'Now-3d', 'now - 3d', 'now-3d/', '2026-01-01'])(
    'rejects %j',
    (expression) => {
      expect(parseRelativeDate(expression)).toBeNull()
      expect(isRelativeDate(expression)).toBe(false)
    },
  )
})

describe('resolveRelativeDate', () => {
  it('returns now unchanged', () => {
    expect(resolve('now').getTime()).toBe(now.getTime())
  })

  it('subtracts every unit', () => {
    expect(resolve('now-30m')).toEqual(new Date(2026, 2, 31, 15, 12, 10, 500))
    expect(resolve('now-12h')).toEqual(new Date(2026, 2, 31, 3, 42, 10, 500))
    expect(resolve('now-3d')).toEqual(new Date(2026, 2, 28, 15, 42, 10, 500))
    expect(resolve('now-1w')).toEqual(new Date(2026, 2, 24, 15, 42, 10, 500))
    expect(resolve('now-6M')).toEqual(new Date(2025, 8, 30, 15, 42, 10, 500))
    expect(resolve('now-1y')).toEqual(new Date(2025, 2, 31, 15, 42, 10, 500))
  })

  it('adds offsets', () => {
    expect(resolve('now+2d')).toEqual(new Date(2026, 3, 2, 15, 42, 10, 500))
    expect(resolve('now+1M')).toEqual(new Date(2026, 3, 30, 15, 42, 10, 500))
  })

  it('crosses month and year boundaries', () => {
    const newYear = new Date(2026, 0, 2, 10)
    expect(resolve('now-3d', newYear)).toEqual(new Date(2025, 11, 30, 10))
    expect(resolve('now-1M', newYear)).toEqual(new Date(2025, 11, 2, 10))
    expect(resolve('now+1M', new Date(2026, 0, 31, 10))).toEqual(new Date(2026, 1, 28, 10))
    expect(resolve('now-1y', new Date(2024, 1, 29, 10))).toEqual(new Date(2023, 1, 28, 10))
  })

  it('rounds down to the start of a unit', () => {
    expect(resolve('now/m')).toEqual(new Date(2026, 2, 31, 15, 42))
    expect(resolve('now/h')).toEqual(new Date(2026, 2, 31, 15))
    expect(resolve('now/d')).toEqual(new Date(2026, 2, 31))
    expect(resolve('now-1d/d')).toEqual(new Date(2026, 2, 30))
    expect(resolve('now/M')).toEqual(new Date(2026, 2, 1))
    expect(resolve('now/y')).toEqual(new Date(2026, 0, 1))
  })

  it('starts the week on Monday', () => {
    expect(resolve('now/w', new Date(2026, 2, 31, 12))).toEqual(new Date(2026, 2, 30))
    expect(resolve('now/w', new Date(2026, 3, 5, 12))).toEqual(new Date(2026, 2, 30))
    expect(resolve('now/w', new Date(2026, 2, 30, 0, 1))).toEqual(new Date(2026, 2, 30))
    expect(resolve('now-1w/w', new Date(2026, 0, 1, 12))).toEqual(new Date(2025, 11, 22))
  })

  it('uses calendar days across a daylight saving change', () => {
    const afterChange = new Date(2026, 2, 30, 12)
    expect(resolve('now-1d', afterChange)).toEqual(new Date(2026, 2, 29, 12))
    expect(resolve('now-1d/d', afterChange)).toEqual(new Date(2026, 2, 29))
    expect(resolve('now-1w', new Date(2026, 3, 1, 8))).toEqual(new Date(2026, 2, 25, 8))
    expect(resolve('now-1d/d', new Date(2026, 9, 26, 12))).toEqual(new Date(2026, 9, 25))
  })

  it('returns null for an invalid expression', () => {
    expect(resolveRelativeDate('now-3x', now)).toBeNull()
  })
})

describe('resolveDateKey', () => {
  it('resolves a relative date to a local date key', () => {
    expect(resolveDateKey('now-3d', now)).toBe('2026-03-28')
    expect(resolveDateKey('now/y', now)).toBe('2026-01-01')
    expect(resolveDateKey('now', now)).toBe(localDateKey(now))
  })

  it('leaves absolute and unknown values unchanged', () => {
    expect(resolveDateKey('2026-02-01', now)).toBe('2026-02-01')
    expect(resolveDateKey('2026-02-01 00:00:00', now)).toBe('2026-02-01 00:00:00')
    expect(resolveDateKey('', now)).toBe('')
    expect(resolveDateKey('soon', now)).toBe('soon')
  })
})
