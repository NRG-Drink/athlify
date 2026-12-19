import type { GridUrlFormat } from '../../components/ag-grid/gridUrlFormat'
import {
  activityFilterModel,
  applyActivityQuery,
  parseActivityQuery,
  splitActivityFilterModel,
} from './activityQuery'

/**
 * The Activities parameters: the checklist filters have their own repeated parameters, the other
 * column filters are one JSON value, and the default sort is left out.
 */
export const activitiesUrlFormat: GridUrlFormat = {
  read: (params) => {
    const query = parseActivityQuery(params)
    return {
      filters: {
        quick: query.quickFilter,
        from: query.fromFilter,
        to: query.toFilter,
        grid: activityFilterModel(query),
      },
      sort: query.sort,
    }
  },
  write: (params, { quick, from, to, grid, sort }) => {
    const query = parseActivityQuery(params)
    return applyActivityQuery(params, {
      ...query,
      ...(grid !== undefined && splitActivityFilterModel(grid)),
      quickFilter: quick ?? query.quickFilter,
      fromFilter: from ?? query.fromFilter,
      toFilter: to ?? query.toFilter,
      sort: sort ?? query.sort,
    })
  },
}
