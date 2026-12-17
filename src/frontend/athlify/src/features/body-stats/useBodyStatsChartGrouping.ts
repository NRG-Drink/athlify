import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ChartGrouping } from '../../lib/aggregate'
import { chartGroupings } from './bodyStatsChartView'

export const BODY_STATS_GROUPING_PARAM = 'chartGrouping'

const AUTO = 'auto'

/** The grouping of a `chartGrouping` URL parameter: a grouping, null for `auto`, undefined if unusable. */
export function parseGroupingParam(raw: string | null): ChartGrouping | null | undefined {
  if (raw === AUTO) return null
  return chartGroupings.find((grouping) => grouping === raw)
}

/** Writes the grouping into `params`; the automatic one is written as `auto` so it beats a remembered choice. */
export function writeGroupingParam(params: URLSearchParams, grouping: ChartGrouping | null) {
  params.set(BODY_STATS_GROUPING_PARAM, grouping ?? AUTO)
}

/**
 * The grouping the user chose for the chart, null while the span decides. A `chartGrouping` URL
 * parameter wins for the view that the link shows; otherwise the choice remembered in the browser applies.
 */
export function useBodyStatsChartGrouping(
  remembered: ChartGrouping | null,
  remember: (grouping: ChartGrouping | null) => void,
) {
  const [searchParams, setSearchParams] = useSearchParams()
  const fromUrl = parseGroupingParam(searchParams.get(BODY_STATS_GROUPING_PARAM))
  const chosen = fromUrl === undefined ? remembered : fromUrl

  const setChosen = useCallback(
    (next: ChartGrouping | null) => {
      remember(next)
      setSearchParams(
        (current) => {
          const written = new URLSearchParams(current)
          writeGroupingParam(written, next)
          return written
        },
        { replace: true },
      )
    },
    [remember, setSearchParams],
  )

  return { chosen, setChosen }
}
