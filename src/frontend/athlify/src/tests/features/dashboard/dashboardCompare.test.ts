import { describe, expect, it } from 'vitest'
import type { TrendSeries } from '../../../components/TrendChart'
import { bucketIndexOf, sharedDomain } from '../../../features/dashboard/dashboardCompare'

const series = (key: string, values: Record<string, number>): TrendSeries => ({
  key,
  label: key,
  unit: 'TSS',
  decimals: 0,
  color: 'red',
  kind: 'line',
  values: new Map(Object.entries(values)),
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
