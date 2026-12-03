import { useCallback, useMemo } from 'react'
import { useQuickFilterDraft } from '../../components/ag-grid/useQuickFilterDraft'
import { applyActivityQuery, parseActivityQuery, type ActivityQuery } from './activityQuery'
import { setActivityFilterValues, type ActivityFilterKey } from './activityFilters'

export type ReplaceParams = (params: URLSearchParams) => void

/** The URL-backed activity filters that the table and the calendar share. */
export function useActivityFilterState(
  searchParams: URLSearchParams,
  replaceParams: ReplaceParams,
) {
  const query = useMemo(() => parseActivityQuery(searchParams), [searchParams])
  const changeQuery = useCallback(
    (next: ActivityQuery) => replaceParams(applyActivityQuery(searchParams, next)),
    [replaceParams, searchParams],
  )
  const commitQuickFilter = useCallback(
    (quickFilter: string) => changeQuery({ ...query, quickFilter }),
    [changeQuery, query],
  )
  const { quickFilter, onQuickFilterChange, showWrittenValue } = useQuickFilterDraft(
    query.quickFilter,
    commitQuickFilter,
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
