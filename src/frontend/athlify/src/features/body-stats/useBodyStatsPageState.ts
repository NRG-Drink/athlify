import { createFlatGridUrlFormat } from '../../components/ag-grid/createFlatGridUrlFormat'
import {
  useGridPageState,
  type GridPageExtra,
  type GridPageFilterControls,
  type GridPageStateConfig,
  type GridSavedViewControls,
} from '../../components/ag-grid/useGridPageState'
import type { BodyStatsFilterInput } from './__generated__/BodyStatsGridPageQuery.graphql'
import { dayEndIso, dayStartIso } from './BodyStatsGridQuery'
import {
  BODY_STATS_COLUMN_STORAGE_KEY,
  BODY_STATS_FROM_PARAM,
  BODY_STATS_QUICK_PARAM,
  BODY_STATS_TO_PARAM,
  bodyStatsGridStateCodec,
  type BodyStatsChartSelection,
  type BodyStatsColumnState,
} from './BodyStatsGridState'
import { BODY_STATS_GROUPING_PARAM } from './useBodyStatsChartGrouping'
import { BODY_STATS_METRIC_PARAM } from './useBodyStatsChartMetrics'

export type BodyStatsPageFilterControls = GridPageFilterControls
export type BodyStatsSavedViewControls = GridSavedViewControls<
  BodyStatsColumnState,
  BodyStatsChartSelection
>

function buildBodyStatsWhere({
  from,
  to,
  term,
}: {
  from: string
  to: string
  term: string
}): BodyStatsFilterInput | null {
  const clauses: BodyStatsFilterInput[] = []
  const start = from ? dayStartIso(from) : null
  const end = to ? dayEndIso(to) : null
  if (start) clauses.push({ date: { gte: start } })
  if (end) clauses.push({ date: { lte: end } })
  if (term) clauses.push({ comment: { contains: term } })
  return clauses.length === 0 ? null : clauses.length === 1 ? clauses[0]! : { and: clauses }
}

const config: GridPageStateConfig<
  BodyStatsColumnState,
  BodyStatsFilterInput,
  BodyStatsChartSelection
> = {
  url: createFlatGridUrlFormat(bodyStatsGridStateCodec, {
    quick: BODY_STATS_QUICK_PARAM,
    from: BODY_STATS_FROM_PARAM,
    to: BODY_STATS_TO_PARAM,
  }),
  savedView: bodyStatsGridStateCodec.savedView,
  columnStorageKey: BODY_STATS_COLUMN_STORAGE_KEY,
  searchStorageKey: 'athlify.bodyStats.search.v1',
  ignoredSearchParams: [BODY_STATS_METRIC_PARAM, BODY_STATS_GROUPING_PARAM],
  viewStorageKey: 'athlify.bodyStats.view.v1',
  savedViewScope: 'BODY_STATS',
  storageLabel: 'Body-Stats',
  widthKey: 'bodyStats',
  buildWhere: buildBodyStatsWhere,
}

/** The table's filters and saved views; a saved view also stores the chart selection (`chart`). */
export function useBodyStatsPageState(chart: GridPageExtra<BodyStatsChartSelection>) {
  return useGridPageState(config, chart)
}
