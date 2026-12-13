import { describe, expect, it } from 'vitest'
import { formatHeartRate } from '../../../features/activities/activityFormatting'

describe('formatHeartRate', () => {
  it('shows the average with min–max as title', () => {
    expect(formatHeartRate(142, 120, 170)).toEqual({ text: '142', title: '120–170' })
  })

  it('shows no title without both bounds', () => {
    expect(formatHeartRate(142, null, 170)).toEqual({ text: '142' })
  })

  it('shows a dash for a missing average but keeps 0 as a value', () => {
    expect(formatHeartRate(null, 120, 170)).toEqual({ text: '—' })
    expect(formatHeartRate(0, null, null)).toEqual({ text: '0' })
  })
})
