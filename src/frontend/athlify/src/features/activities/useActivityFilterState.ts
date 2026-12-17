import { useCallback, useMemo } from 'react'
import { updateRememberedSearch } from '../../components/useRememberedSearch'
import { useQuickFilterDraft } from '../../components/ag-grid/useQuickFilterDraft'
import { applyActivityQuery, parseActivityQuery, type ActivityQuery } from './activityQuery'
import {
  pruneActivityFilters,
  setActivityFilterValues,
  type ActivityFilterKey,
  type KnownActivityIds,
} from './activityFilters'

export const ACTIVITIES_SEARCH_STORAGE_KEY = 'athlify.activities.search.v1'
export const ACTIVITIES_CALENDAR_SEARCH_STORAGE_KEY = 'athlify.activities.calendar.search.v1'

export type ReplaceParams = (params: URLSearchParams) => void

/** The URL-backed activity filters that the table and the calendar share. */
export function useActivityFilterState(
  searchParams: URLSearchParams,
  replaceParams: ReplaceParams,
  searchStorageKey: string,
  known: KnownActivityIds,
) {
  const parsed = useMemo(() => parseActivityQuery(searchParams), [searchParams])
  const query = useMemo(() => {
    const filters = pruneActivityFilters(parsed.filters, known)
    return filters === parsed.filters ? parsed : { ...parsed, filters }
  }, [parsed, known])
  const changeQuery = useCallback(
    (next: ActivityQuery) => replaceParams(applyActivityQuery(searchParams, next)),
    [replaceParams, searchParams],
  )
  const commitQuickFilter = useCallback(
    (quickFilter: string) => changeQuery({ ...query, quickFilter }),
    [changeQuery, query],
  )
  const flushQuickFilter = useCallback(
    (value: string) =>
      updateRememberedSearch(searchStorageKey, (params) =>
        applyActivityQuery(params, { ...parseActivityQuery(params), quickFilter: value }),
      ),
    [searchStorageKey],
  )
  const { quickFilter, onQuickFilterChange, showWrittenValue } = useQuickFilterDraft(
    query.quickFilter,
    commitQuickFilter,
    flushQuickFilter,
  )
  const currentQuery = useMemo(() => ({ ...query, quickFilter }), [query, quickFilter])

  const onActivityFilterChange = useCallback(
    (key: ActivityFilterKey, values: string[]) =>
      changeQuery({
        ...currentQuery,
        filters: setActivityFilterValues(currentQuery.filters, key, values),
      }),
    [changeQuery, currentQuery],
  )

  const onResetCategoryFilters = useCallback(() => {
    showWrittenValue('')
    changeQuery({ ...currentQuery, filters: {}, gridFilters: {}, quickFilter: '' })
  }, [changeQuery, currentQuery, showWrittenValue])

  return {
    query,
    currentQuery,
    changeQuery,
    quickFilter,
    onQuickFilterChange,
    showWrittenValue,
    onActivityFilterChange,
    onResetCategoryFilters,
  }
}
