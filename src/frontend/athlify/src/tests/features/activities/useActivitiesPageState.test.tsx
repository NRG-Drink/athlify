import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { localDateKey } from '../../../lib/period'
import { activitiesSavedViewCodec } from '../../../features/activities/ActivitiesGridState'
import { useActivitiesPageState } from '../../../features/activities/useActivitiesPageState'
import { defaultActivitySort } from '../../../features/activities/activityQuery'
import { relayHookWrapper } from '../../utils/relay'
import { createSavedViewsServer, type ServerSavedView } from '../../utils/savedViews'

function renderState(
  searchParams: URLSearchParams,
  replaceParams = vi.fn(),
  views: ServerSavedView[] = [],
) {
  const { wrapper } = relayHookWrapper(createSavedViewsServer(views).handle)
  return renderHook(() => useActivitiesPageState(searchParams, replaceParams), { wrapper })
}

describe('Activities page state', () => {
  it('sets the inclusive year-to-date range through today', () => {
    const replaceParams = vi.fn()
    const { result } = renderState(new URLSearchParams('sort=-distance'), replaceParams)
    const today = new Date()

    act(() => result.current.filters.onFilterYearToDate())

    const next = replaceParams.mock.calls[0]?.[0] as URLSearchParams
    expect(next.get('from')).toBe(`${today.getFullYear()}-01-01`)
    expect(next.get('to')).toBe(localDateKey(today))
    expect(next.get('sort')).toBe('-distance')
  })

  it('resets filters without changing the sort or unrelated URL parameters', () => {
    const replaceParams = vi.fn()
    const { result } = renderState(
      new URLSearchParams('q=ride&from=2026-01-01&sort=-distance&tab=history'),
      replaceParams,
    )

    act(() => result.current.filters.onResetFilters())

    const next = replaceParams.mock.calls[0]?.[0] as URLSearchParams
    expect(next.get('q')).toBeNull()
    expect(next.get('from')).toBeNull()
    expect(next.get('sort')).toBe('-distance')
    expect(next.get('tab')).toBe('history')
  })

  it('resets filters and sorting, while preserving unrelated URL parameters', () => {
    const replaceParams = vi.fn()
    const { result } = renderState(new URLSearchParams('q=ride&sort=-distance&tab=history'), replaceParams)

    act(() => result.current.filters.onResetTable())

    const next = replaceParams.mock.calls[0]?.[0] as URLSearchParams
    expect(next.get('q')).toBeNull()
    expect(next.get('sort')).toBeNull()
    expect(next.get('tab')).toBe('history')
  })

  it('selects only the picked view and drops it when its column layout no longer matches', async () => {
    const query = {
      filters: {},
      gridFilters: {},
      quickFilter: '',
      fromFilter: '',
      toFilter: '',
      sort: defaultActivitySort,
    }
    const dateColumns = [{ colId: 'date', width: 180 }]
    const distanceColumns = [{ colId: 'distance', width: 120 }]
    const stored = (id: string, name: string, columns: typeof dateColumns): ServerSavedView => ({
      id,
      scope: 'ACTIVITIES',
      name,
      version: activitiesSavedViewCodec.version,
      data: activitiesSavedViewCodec.serialize({ query, columns }),
    })

    const { result } = renderState(new URLSearchParams(), vi.fn(), [
      stored('date-view', 'Date view', dateColumns),
      stored('distance-view', 'Distance view', distanceColumns),
    ])
    await waitFor(() => expect(result.current.views.items).toHaveLength(2))
    act(() => result.current.onColumnStateChange(distanceColumns))

    expect(result.current.views.selectedId).toBe('')

    act(() => result.current.views.onApply('distance-view'))
    expect(result.current.views.selectedId).toBe('distance-view')

    act(() => result.current.onColumnStateChange(dateColumns))
    expect(result.current.views.selectedId).toBe('')

    act(() => result.current.views.onApply(''))
    expect(result.current.views.selectedId).toBe('')
  })
})
