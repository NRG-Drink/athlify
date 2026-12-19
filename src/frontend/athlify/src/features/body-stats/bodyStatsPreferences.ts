import { useCallback, useState } from 'react'
import { chartGroupings } from './bodyStatsChartView'
import type { ChartGrouping } from '../../lib/aggregate'
import { parseChartKinds } from '../dashboard/dashboardPreferences'
import type { ChartKind } from '../dashboard/dashboardMetrics'
import { bodyStatsMetrics, type BodyStatsMetricKey } from './bodyStatsMetrics'

export const BODY_STATS_PREFERENCES_STORAGE_KEY = 'athlify.bodyStats.preferences.v1'
export const BODY_STATS_EXTRA_STORAGE_KEY = 'athlify.bodyStats.extra.v1'

/** What the browser remembers about the page itself; no saved view holds it. */
export interface BodyStatsPagePreferences {
  /** Whether the filter and view panel above the chart is expanded; null while the user has not chosen. */
  controlsOpen: boolean | null
  /** Whether the chart panel is expanded. */
  chartOpen: boolean
}

/**
 * The chart's display settings; a saved view holds them. The metrics of the chart are not among
 * them: they belong to the account (see `useBodyStatsChartMetrics`).
 */
export interface BodyStatsViewExtra {
  /** Chart type the user picked per metric id (`body.<key>`); metrics without an entry use their default. */
  chartKinds: Record<string, ChartKind>
  /** The grouping the user picked for the chart; null lets the span decide. */
  chartGrouping: ChartGrouping | null
}

export type BodyStatsPreferences = BodyStatsPagePreferences & BodyStatsViewExtra

const asRecord = (value: unknown) =>
  (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>

function parseJson(raw: string | null): unknown {
  if (!raw) return null
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

export function parseBodyStatsPreferences(raw: string | null): BodyStatsPagePreferences {
  const { controlsOpen, chartOpen } = asRecord(parseJson(raw))
  return {
    controlsOpen: typeof controlsOpen === 'boolean' ? controlsOpen : null,
    chartOpen: typeof chartOpen === 'boolean' ? chartOpen : true,
  }
}

export function parseBodyStatsExtra(raw: string | null): BodyStatsViewExtra {
  const { chartKinds, chartGrouping } = asRecord(parseJson(raw))
  return {
    chartKinds: parseChartKinds(chartKinds),
    chartGrouping: chartGroupings.find((grouping) => grouping === chartGrouping) ?? null,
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

function readStored(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch (error) {
    console.error('Could not restore Body-Stats preferences.', error)
    return null
  }
}

function readPreferences(): BodyStatsPreferences {
  return {
    ...parseBodyStatsPreferences(readStored(BODY_STATS_PREFERENCES_STORAGE_KEY)),
    ...parseBodyStatsExtra(readStored(BODY_STATS_EXTRA_STORAGE_KEY)),
  }
}

/** The remembered page choices and chart settings, and a setter that stores a change at once. */
export function useBodyStatsPreferences() {
  const [preferences, setPreferences] = useState(readPreferences)

  const updatePreferences = useCallback((change: Partial<BodyStatsPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...change }
      const { controlsOpen, chartOpen, chartKinds, chartGrouping } = next
      try {
        window.localStorage.setItem(
          BODY_STATS_PREFERENCES_STORAGE_KEY,
          JSON.stringify({ controlsOpen, chartOpen }),
        )
        window.localStorage.setItem(
          BODY_STATS_EXTRA_STORAGE_KEY,
          JSON.stringify({ chartKinds, chartGrouping }),
        )
      } catch (error) {
        console.error('Could not save Body-Stats preferences.', error)
      }
      return next
    })
  }, [])

  return { preferences, updatePreferences }
}
