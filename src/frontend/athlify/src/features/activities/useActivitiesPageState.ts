import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  useGridPageState,
  type GridPageStateConfig,
} from '../../components/ag-grid/useGridPageState'
import { localDateKey, yearStartKey } from '../../lib/period'
import {
  ACTIVITIES_COLUMN_STORAGE_KEY,
  activitiesSavedViewCodec,
  type ActivitiesColumnState,
} from './ActivitiesGridState'
import {
  pruneActivityFilters,
  setActivityFilterValues,
  type ActivityFilterKey,
  type KnownActivityIds,
} from './activityFilters'
import { activityFilterModel, parseActivityQuery, splitActivityFilterModel } from './activityQuery'
import { activitiesUrlFormat } from './activitiesUrlFormat'
import { MERGE_PARAM } from './activityMerge'
import { ACTIVITIES_SEARCH_STORAGE_KEY } from './useActivityFilterState'

const config: GridPageStateConfig<ActivitiesColumnState, never> = {
  url: activitiesUrlFormat,
  savedView: activitiesSavedViewCodec,
  columnStorageKey: ACTIVITIES_COLUMN_STORAGE_KEY,
  searchStorageKey: ACTIVITIES_SEARCH_STORAGE_KEY,
  ignoredSearchParams: [MERGE_PARAM],
  viewStorageKey: 'athlify.activities.view.v1',
  savedViewScope: 'ACTIVITIES',
  storageLabel: 'Activities',
  widthKey: 'activities',
  yearToDate: (now) => ({ from: yearStartKey(now), to: localDateKey(now) }),
}

/** The Activities table's filters and saved views: the shared grid page state plus the checklists. */
export function useActivitiesPageState(known: KnownActivityIds) {
  const pruneGridFilters = useCallback(
    (model: Record<string, unknown>) => {
      const { filters, gridFilters } = splitActivityFilterModel(model)
      const pruned = pruneActivityFilters(filters, known)
      return pruned === filters ? model : activityFilterModel({ filters: pruned, gridFilters })
    },
    [known],
  )
  const state = useGridPageState(config, undefined, pruneGridFilters)
  const [searchParams] = useSearchParams()
  const query = useMemo(() => {
    const parsed = parseActivityQuery(searchParams)
    const filters = pruneActivityFilters(parsed.filters, known)
    return filters === parsed.filters ? parsed : { ...parsed, filters }
  }, [searchParams, known])
  const { onGridStateChange, filterModel } = state

  const onActivityFilterChange = useCallback(
    (key: ActivityFilterKey, values: string[]) => {
      const { gridFilters } = splitActivityFilterModel(filterModel)
      const filters = setActivityFilterValues(query.filters, key, values)
      onGridStateChange(activityFilterModel({ filters, gridFilters }), query.sort)
    },
    [filterModel, onGridStateChange, query],
  )

  return {
    ...state,
    query,
    filters: { ...state.filters, activityFilters: query.filters, onActivityFilterChange },
  }
}

export type ActivitiesPageState = ReturnType<typeof useActivitiesPageState>
