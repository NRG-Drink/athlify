import { useCallback, useState } from 'react'
import { chartGroupings } from './bodyStatsChartView'
import type { ChartGrouping } from '../../lib/aggregate'
import { parseChartKinds } from '../dashboard/dashboardPreferences'
import type { ChartKind } from '../dashboard/dashboardMetrics'
import { bodyStatsMetrics, type BodyStatsMetricKey } from './bodyStatsMetrics'

export const BODY_STATS_PREFERENCES_STORAGE_KEY = 'athlify.bodystats.preferences.v1'

/**
 * Page choices that the browser remembers; filters stay in the URL so a link reproduces a view.
 * The metrics of the chart are not among them: they belong to the account (see
 * `useBodyStatsChartMetrics`).
 */
export interface BodyStatsPreferences {
  /** Whether the filter and view panel above the chart is expanded. */
  controlsOpen: boolean
  /** Whether the chart panel is expanded. */
  chartOpen: boolean
  /** Chart type the user picked per metric id (`body.<key>`); metrics without an entry use their default. */
  chartKinds: Record<string, ChartKind>
  /** The grouping the user picked for the chart; null lets the span decide. */
  chartGrouping: ChartGrouping | null
}

export const defaultBodyStatsPreferences: BodyStatsPreferences = {
  controlsOpen: true,
  chartOpen: true,
  chartKinds: {},
  chartGrouping: null,
}

export function parseBodyStatsPreferences(raw: string | null): BodyStatsPreferences {
  if (!raw) return defaultBodyStatsPreferences
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return defaultBodyStatsPreferences
    const { controlsOpen, chartOpen, chartKinds, chartGrouping } = value as Record<string, unknown>
    return {
      controlsOpen:
        typeof controlsOpen === 'boolean' ? controlsOpen : defaultBodyStatsPreferences.controlsOpen,
      chartOpen: typeof chartOpen === 'boolean' ? chartOpen : defaultBodyStatsPreferences.chartOpen,
      chartKinds: parseChartKinds(chartKinds),
      chartGrouping: chartGroupings.find((grouping) => grouping === chartGrouping) ?? null,
    }
  } catch {
    return defaultBodyStatsPreferences
  }
}

/**
 * The single measurement that an older version stored in the browser, as the starting selection of
 * an account that has not chosen metrics yet; undefined when there is none.
 */
export function parseLegacyMetric(raw: string | null): BodyStatsMetricKey | undefined {
  if (!raw) return undefined
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return undefined
    const { metric } = value as Record<string, unknown>
    return bodyStatsMetrics.find(({ key }) => key === metric)?.key
  } catch {
    return undefined
  }
}

export function readLegacyMetric(): BodyStatsMetricKey | undefined {
  try {
    return parseLegacyMetric(window.localStorage.getItem(BODY_STATS_PREFERENCES_STORAGE_KEY))
  } catch {
    return undefined
  }
}

function readPreferences(): BodyStatsPreferences {
  try {
    return parseBodyStatsPreferences(
      window.localStorage.getItem(BODY_STATS_PREFERENCES_STORAGE_KEY),
    )
  } catch (error) {
    console.error('Could not restore Body-Stats preferences.', error)
    return defaultBodyStatsPreferences
  }
}

/** The remembered page choices and a setter that stores a change at once. */
export function useBodyStatsPreferences() {
  const [preferences, setPreferences] = useState(readPreferences)

  const updatePreferences = useCallback((change: Partial<BodyStatsPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...change }
      try {
        window.localStorage.setItem(BODY_STATS_PREFERENCES_STORAGE_KEY, JSON.stringify(next))
      } catch (error) {
        console.error('Could not save Body-Stats preferences.', error)
      }
      return next
    })
  }, [])

  return { preferences, updatePreferences }
}
