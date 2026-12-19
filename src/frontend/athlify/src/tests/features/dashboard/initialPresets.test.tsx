import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { defaultDashboardExtra } from '../../../features/dashboard/dashboardPreferences'
import { defaultDashboardColumns } from '../../../features/dashboard/dashboardTableColumns'
import { writeDashboardUrl } from '../../../features/dashboard/dashboardUrlFormat'
import { dashboardViewCodec } from '../../../features/dashboard/dashboardViewCodec'
import { useDashboardPageState } from '../../../features/dashboard/useDashboardPageState'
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

  it.each(initialPresets)('$germanName selects its period and grouping', ({ data }) => {
    const view = dashboardViewCodec.parse(data, dashboardViewCodec.version)!
    const search = writeDashboardUrl(new URLSearchParams(), view.filters, []).toString()
    const wrapper = ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[`/?${search}`]}>{children}</MemoryRouter>
    )

    const { result } = renderHook(() => useDashboardPageState(), { wrapper })

    expect(result.current.viewFilters).toEqual(view.filters)
    expect(result.current.sort).toEqual(view.sort)
  })
})
