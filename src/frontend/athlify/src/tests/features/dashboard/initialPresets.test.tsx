import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { defaultDashboardExtra } from '../../../features/dashboard/dashboardPreferences'
import { defaultDashboardColumns } from '../../../features/dashboard/dashboardTableColumns'
import { dashboardViewCodec } from '../../../features/dashboard/dashboardViewCodec'
import { useDashboardPageState } from '../../../features/dashboard/useDashboardPageState'
import { dashboardViewMatches } from '../../../features/dashboard/useDashboardViews'
import { periods } from '../../../lib/period'
/** The presets the backend stores for a new user; its test compares `InitialSavedViews.cs` with it. */
import initialPresets from './initialPresets.fixture.json'

describe('initial Dashboard presets', () => {
  it('cover every period', () => {
    expect(initialPresets.map(({ data }) => data.filters.period)).toEqual([...periods])
  })

  it.each(initialPresets)('$germanName is read and written unchanged', ({ data }) => {
    const view = dashboardViewCodec.parse(data, dashboardViewCodec.version)

    expect(view).not.toBeNull()
    expect(dashboardViewCodec.serialize(view!)).toEqual(data)
    expect(view?.columns).toEqual(defaultDashboardColumns)
    expect(view?.extra).toEqual(defaultDashboardExtra)
  })

  it.each(initialPresets)('$germanName is not changed once the page shows it', ({ data }) => {
    const view = dashboardViewCodec.parse(data, dashboardViewCodec.version)!
    const wrapper = ({ children }: { children: ReactNode }) => (
      <MemoryRouter>{children}</MemoryRouter>
    )
    const { result } = renderHook(() => useDashboardPageState(), { wrapper })

    act(() => result.current.applyFilters(view.filters, view.sort ?? []))

    const { viewFilters, sort } = result.current
    expect(viewFilters).toEqual(view.filters)
    expect(sort).toEqual(view.sort)
    expect(
      dashboardViewMatches(view, {
        filters: viewFilters,
        sort,
        columns: [...defaultDashboardColumns],
        extra: defaultDashboardExtra,
      }),
    ).toBe(true)
  })
})
