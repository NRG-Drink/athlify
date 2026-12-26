import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CHART_PAGE_SIZE,
  DEFAULT_CHART_PAGE_SIZE,
  DEFAULT_GRID_PAGE_SIZE,
  DEFAULT_REQUEST_TIMEOUT_MS,
  GRID_PAGE_SIZE,
  REQUEST_TIMEOUT_MS,
  readPositiveInt,
} from './buildConfig'

describe('readPositiveInt', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses the default for a missing or empty value without a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(readPositiveInt('X', undefined, 7)).toBe(7)
    expect(readPositiveInt('X', '  ', 7)).toBe(7)
    expect(warn).not.toHaveBeenCalled()
  })

  it('reads a valid whole number', () => {
    expect(readPositiveInt('X', '42', 7)).toBe(42)
  })

  it.each(['0', '-3', '1.5', 'abc'])('falls back loudly for %s', (raw) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(readPositiveInt('X', raw, 7)).toBe(7)
    expect(warn).toHaveBeenCalledOnce()
  })
})

describe('build-time defaults', () => {
  it('keep the values that were hard-coded before', () => {
    expect(REQUEST_TIMEOUT_MS).toBe(DEFAULT_REQUEST_TIMEOUT_MS)
    expect(GRID_PAGE_SIZE).toBe(DEFAULT_GRID_PAGE_SIZE)
    expect(CHART_PAGE_SIZE).toBe(DEFAULT_CHART_PAGE_SIZE)
    expect([REQUEST_TIMEOUT_MS, GRID_PAGE_SIZE, CHART_PAGE_SIZE]).toEqual([15_000, 100, 200])
  })
})
