import { describe, expect, it } from 'vitest'
import {
  parseCompareMode,
  previousRange,
  rangeDays,
  resolveCompareRange,
  sameRangeLastYear,
  shiftYears,
} from '../../lib/compareRange'

describe('parseCompareMode', () => {
  it('accepts the known modes and treats anything else as off', () => {
    expect(parseCompareMode('lastYear')).toBe('lastYear')
    expect(parseCompareMode('previous')).toBe('previous')
    expect(parseCompareMode('custom')).toBeUndefined()
    expect(parseCompareMode(null)).toBeUndefined()
    expect(parseCompareMode('bogus')).toBeUndefined()
  })
})

describe('shiftYears', () => {
  it('keeps the calendar day', () => {
    expect(shiftYears('2026-11-28', -1)).toBe('2025-11-28')
  })

  it('moves a leap day to 28 February', () => {
    expect(shiftYears('2024-02-29', -1)).toBe('2023-02-28')
    expect(shiftYears('2024-02-29', -4)).toBe('2020-02-29')
  })
})

describe('rangeDays', () => {
  it('counts both ends, also across a daylight-saving change', () => {
    expect(rangeDays({ from: '2026-11-01', to: '2026-11-30' })).toBe(30)
    expect(rangeDays({ from: '2026-03-01', to: '2026-03-31' })).toBe(31)
    expect(rangeDays({ from: '2024-01-01', to: '2024-12-31' })).toBe(366)
  })
})

describe('sameRangeLastYear', () => {
  it('compares a partial current year with the same part of last year', () => {
    expect(sameRangeLastYear({ from: '2026-01-01', to: '2026-11-28' })).toEqual({
      from: '2025-01-01',
      to: '2025-11-28',
    })
  })

  it('ends a leap-year February on the 28th of the year before', () => {
    expect(sameRangeLastYear({ from: '2024-02-01', to: '2024-02-29' })).toEqual({
      from: '2023-02-01',
      to: '2023-02-28',
    })
  })
})

describe('previousRange', () => {
  it('has the same length and ends the day before the range', () => {
    expect(previousRange({ from: '2026-11-01', to: '2026-11-30' })).toEqual({
      from: '2026-10-02',
      to: '2026-10-31',
    })
  })

  it('crosses a year boundary', () => {
    expect(previousRange({ from: '2026-01-01', to: '2026-01-10' })).toEqual({
      from: '2025-12-22',
      to: '2025-12-31',
    })
  })
})

describe('resolveCompareRange', () => {
  const main = { from: '2026-11-01', to: '2026-11-30' }

  it('derives the comparison range from the main range', () => {
    expect(resolveCompareRange({ mode: 'lastYear', main, mainUnbounded: false })).toEqual({
      mode: 'lastYear',
      range: { from: '2025-11-01', to: '2025-11-30' },
    })
    expect(resolveCompareRange({ mode: 'previous', main, mainUnbounded: false })).toEqual({
      mode: 'previous',
      range: { from: '2026-10-02', to: '2026-10-31' },
    })
  })

  it('has no comparison range when the main range has no start', () => {
    const unbounded = { from: '1900-01-01', to: '2026-11-28' }
    expect(
      resolveCompareRange({ mode: 'lastYear', main: unbounded, mainUnbounded: true }),
    ).toBeUndefined()
    expect(
      resolveCompareRange({ mode: 'previous', main: unbounded, mainUnbounded: true }),
    ).toBeUndefined()
  })
})
