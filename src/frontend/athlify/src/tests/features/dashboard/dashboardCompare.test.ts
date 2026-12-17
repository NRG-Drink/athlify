import { describe, expect, it } from 'vitest'
import type { TrendSeries } from '../../../components/TrendChart'
import {
  alignBuckets,
  bucketIndexOf,
  sharedDomain,
  sharedDomainsByUnit,
} from '../../../features/dashboard/dashboardCompare'
import { bucketRange, type Grouping } from '../../../lib/aggregate'
import { dateFromKey, localDateKey } from '../../../lib/period'

const series = (key: string, values: Record<string, number>): TrendSeries => ({
  key,
  label: key,
  unit: 'TSS',
  decimals: 0,
  color: 'red',
  kind: 'line',
  values: new Map(Object.entries(values)),
})

describe('sharedDomainsByUnit', () => {
  const inUnit = (unit: TrendSeries['unit'], values: Record<string, number>): TrendSeries => ({
    ...series(unit, values),
    unit,
  })

  it('shares one range per unit across the panels', () => {
    expect(
      sharedDomainsByUnit(
        [inUnit('km', { a: 10 }), inUnit('h', { a: 2 })],
        [inUnit('km', { b: 50 }), inUnit('TSS', { b: 300 })],
      ),
    ).toEqual({ km: [0, 50], h: [0, 2], TSS: [0, 300] })
  })

  it('shares one range per named axis across units and panels', () => {
    const onAxis = (unit: TrendSeries['unit'], values: Record<string, number>): TrendSeries => ({
      ...inUnit(unit, values),
      axis: 'fitness',
    })
    expect(
      sharedDomainsByUnit(
        [onAxis('CTL', { a: 20 }), onAxis('TSB', { a: -30 })],
        [onAxis('ATL', { b: 50 })],
      ),
    ).toEqual({ fitness: [-30, 50] })
  })

  it('leaves out units without a value', () => {
    expect(sharedDomainsByUnit([inUnit('km', {})], [])).toEqual({})
  })
})

describe('sharedDomain', () => {
  it('spans the values of every panel and starts at zero', () => {
    expect(sharedDomain([series('tss', { a: 40, b: 80 })], [series('tss', { c: 120 })])).toEqual([
      0, 120,
    ])
  })

  it('reaches below zero for negative values such as the form', () => {
    expect(
      sharedDomain(
        [series('ctl', { a: 50 }), series('tsb', { a: -25 })],
        [series('tsb', { b: -40 })],
      ),
    ).toEqual([-40, 50])
  })

  it('is undefined without any value', () => {
    expect(sharedDomain([series('tss', {})], [])).toBeUndefined()
  })
})

describe('bucketIndexOf', () => {
  const buckets = [{ key: '2026-10-26' }, { key: '2026-11-02' }]

  it('finds the position of a bucket by its key', () => {
    expect(bucketIndexOf(buckets, '2026-11-02')).toBe(1)
  })

  it('is undefined for a missing or unknown key', () => {
    expect(bucketIndexOf(buckets, undefined)).toBeUndefined()
    expect(bucketIndexOf(buckets, '2025-11-03')).toBeUndefined()
  })
})

const bucketsOf = (from: string, to: string, grouping: Grouping) =>
  bucketRange(dateFromKey(from), dateFromKey(to), grouping).map((start) => ({
    key: localDateKey(start),
    start,
  }))

describe('alignBuckets', () => {
  it('pairs the same calendar week last year when the ranges start in different weeks', () => {
    const main = bucketsOf('2026-08-31', '2026-11-29', 'week')
    const comparison = bucketsOf('2025-08-31', '2025-11-29', 'week')

    const { toMain, toComparison } = alignBuckets(main, comparison, 'lastYear', 'week')

    expect(toMain.get('2025-09-29')).toBe('2026-09-28')
    expect(toComparison.get('2026-09-28')).toBe('2025-09-29')
    expect(toMain.get('2025-08-25')).toBeUndefined()
    expect(toComparison.get('2026-08-31')).toBe('2025-09-01')
  })

  it('pairs weeks across New Year and leaves week 53 alone', () => {
    // 2026 has 53 ISO weeks, so CW 52 starts on 21.12.2026 and on 27.12.2027.
    const main = bucketsOf('2027-12-01', '2028-01-10', 'week')
    const comparison = bucketsOf('2026-12-01', '2027-01-10', 'week')

    const { toMain } = alignBuckets(main, comparison, 'lastYear', 'week')

    expect(toMain.get('2026-12-21')).toBe('2027-12-27')
    expect(toMain.get('2026-12-28')).toBeUndefined()
    expect(toMain.get('2027-01-04')).toBe('2028-01-03')
  })

  it('pairs the same month, day and year last year', () => {
    const months = alignBuckets(
      bucketsOf('2026-08-31', '2026-11-29', 'month'),
      bucketsOf('2025-08-31', '2025-11-29', 'month'),
      'lastYear',
      'month',
    )
    expect(months.toMain.get('2025-08-01')).toBe('2026-08-01')
    expect(months.toMain.get('2025-11-01')).toBe('2026-11-01')

    const days = alignBuckets(
      bucketsOf('2025-02-27', '2025-03-01', 'day'),
      bucketsOf('2024-02-27', '2024-03-01', 'day'),
      'lastYear',
      'day',
    )
    expect(days.toMain.get('2024-02-28')).toBe('2025-02-28')
    expect(days.toMain.get('2024-02-29')).toBeUndefined()
    expect(days.toMain.get('2024-03-01')).toBe('2025-03-01')

    const years = alignBuckets(
      bucketsOf('2026-01-01', '2026-12-31', 'year'),
      bucketsOf('2025-01-01', '2025-12-31', 'year'),
      'lastYear',
      'year',
    )
    expect(years.toMain.get('2025-01-01')).toBe('2026-01-01')
  })

  it('pairs the previous period by position', () => {
    const main = bucketsOf('2026-09-02', '2026-11-29', 'week')
    const comparison = bucketsOf('2026-06-05', '2026-09-01', 'week')

    const { toMain, toComparison } = alignBuckets(main, comparison, 'previous', 'week')

    expect(toMain.get('2026-06-01')).toBe('2026-08-31')
    expect(toComparison.get('2026-11-23')).toBe('2026-08-24')
    expect(toMain.get('2026-08-31')).toBeUndefined()
  })
})
