import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDashboardPageState } from '../../../features/dashboard/useDashboardPageState'

const renderState = (search: string) =>
  renderHook(() => useDashboardPageState(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[`/?${search}`]}>{children}</MemoryRouter>
    ),
  }).result.current

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 9, 10, 15))
})

afterEach(() => vi.useRealTimers())

describe('Dashboard relative date range', () => {
  it('resolves the range for the queries and keeps the expressions in the stored search', () => {
    const state = renderState('from=now-6d/d&to=now/d')

    expect(state.range).toEqual({ from: '2026-10-04', to: '2026-10-10' })
    expect(state.rangeInput).toEqual({ from: 'now-6d/d', to: 'now/d' })
    const search = new URLSearchParams(state.search)
    expect(search.get('from')).toBe('now-6d/d')
    expect(search.get('to')).toBe('now/d')
  })

  it('keeps absolute ranges unchanged', () => {
    const state = renderState('from=2026-09-01&to=2026-09-30')

    expect(state.range).toEqual({ from: '2026-09-01', to: '2026-09-30' })
    expect(state.rangeInput).toEqual(state.range)
  })

  it('falls back to the default range for an invalid expression', () => {
    const state = renderState('from=now-3x&to=now')

    expect(state.rangeInput).toEqual(state.range)
    expect(state.range.to).toBe('2026-10-10')
  })
})
