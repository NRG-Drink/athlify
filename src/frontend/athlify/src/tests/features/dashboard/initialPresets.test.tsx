import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { dashboardViewCodec } from '../../../features/dashboard/dashboardPreferences'
import { useDashboardPageState } from '../../../features/dashboard/useDashboardPageState'
import type { Grouping } from '../../../lib/aggregate'
import { periods, type Period } from '../../../lib/period'

/** The payloads the backend stores for a new user (`InitialSavedViews.cs`). */
const initialPayloads: { period: Period; grouping: Grouping; search: string }[] = [
  { period: '42d', grouping: 'day', search: 'period=42d&group=day' },
  { period: 'ytd', grouping: 'week', search: 'period=ytd&group=week' },
  { period: 'firstHalf', grouping: 'week', search: 'period=firstHalf&group=week' },
  { period: 'secondHalf', grouping: 'week', search: 'period=secondHalf&group=week' },
  { period: 'fullYear', grouping: 'month', search: 'period=fullYear&group=month' },
  { period: 'all', grouping: 'year', search: 'period=all&group=year' },
]

describe('initial Dashboard presets', () => {
  it('cover every period', () => {
    expect(initialPayloads.map(({ period }) => period)).toEqual([...periods])
  })

  it.each(initialPayloads)(
    '$period is a valid payload that selects its period',
    ({ period, grouping, search }) => {
      expect(dashboardViewCodec.parse({ search }, 1)).toEqual({ search })

      const wrapper = ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[`/?${search}`]}>{children}</MemoryRouter>
      )
      const { result } = renderHook(() => useDashboardPageState(), { wrapper })

      expect(result.current.period).toBe(period)
      expect(result.current.grouping).toBe(grouping)
      expect(result.current.search).toBe(search)
    },
  )
})
