import { useCallback, useState } from 'react'
import {
  chartMetricById,
  currentChartMetricId,
  chartMetricGroups,
  chartMetrics,
  chartMetricsOfGroup,
  defaultChartMetricIds,
  parseChartKind,
  parseChartMetricIds,
  parseTrackMetric,
  type ChartKind,
} from './dashboardMetrics'

export const DASHBOARD_EXTRA_STORAGE_KEY = 'athlify.dashboard.extra.v1'
export const DASHBOARD_VIEW_STORAGE_KEY = 'athlify.dashboard.view.v1'
export const DASHBOARD_PREFERENCES_STORAGE_KEY = 'athlify.dashboard.preferences.v1'

/** Page choices that the browser remembers; filters stay in the URL so a link reproduces a view. */
export const dashboardCards = ['table'] as const

export type DashboardCard = (typeof dashboardCards)[number]

/** Share of a row, in percent, that the table takes in the stacked layout. */
export const DASHBOARD_TABLE_WIDTH = { min: 25, max: 70, default: 40 } as const

export function clampTableWidth(value: number): number {
  return Math.min(DASHBOARD_TABLE_WIDTH.max, Math.max(DASHBOARD_TABLE_WIDTH.min, Math.round(value)))
}

/** One chart card of the Dashboard: its own metrics and chart types. */
export interface DashboardChartConfig {
  id: string
  /** Whether the chart card is expanded. */
  open: boolean
  /** Ids of the metrics the chart shows (`<group>.<key>`); never empty. */
  metrics: string[]
  /** Chart type the user picked per metric id; metrics without an entry use their default. */
  kinds: Record<string, ChartKind>
  /** Whether the events of the range are marked in the chart. */
  showEvents: boolean
}

/** What the browser remembers about the page itself; no saved preset holds it. */
export interface DashboardPreferences {
  /** Whether the filter panel above the charts is expanded; null while the user has not chosen. */
  controlsOpen: boolean | null
  /** Which panels are expanded. */
  cardsOpen: Record<DashboardCard, boolean>
}

/** The display settings besides the table columns; a saved preset holds them. */
export interface DashboardViewExtra {
  /** The chart cards in display order; never empty. */
  charts: DashboardChartConfig[]
  /** Share of a row, in percent, that the table takes next to the charts in the stacked layout. */
  tableWidth: number
}

export const defaultDashboardPreferences: DashboardPreferences = {
  controlsOpen: null,
  cardsOpen: { table: true },
}

export const defaultDashboardExtra: DashboardViewExtra = {
  charts: [
    { id: 'chart-1', open: true, metrics: [...defaultChartMetricIds], kinds: {}, showEvents: true },
  ],
  tableWidth: DASHBOARD_TABLE_WIDTH.default,
}

export function parseChartKinds(raw: unknown): Record<string, ChartKind> {
  if (typeof raw !== 'object' || raw === null) return {}
  const kinds: Record<string, ChartKind> = {}
  for (const [storedId, stored] of Object.entries(raw)) {
    const id = currentChartMetricId(storedId)
    const kind = parseChartKind(stored)
    if (kind && chartMetricById(id)) kinds[id] = kind
  }
  return kinds
}

function parseCharts(raw: unknown, legacy: DashboardChartConfig): DashboardChartConfig[] {
  const seen = new Set<string>()
  const charts = (Array.isArray(raw) ? raw : []).flatMap((item: unknown, index) => {
    if (typeof item !== 'object' || item === null) return []
    const { id, open, metrics, kinds, showEvents } = item as Record<string, unknown>
    const unique = typeof id === 'string' && id !== '' && !seen.has(id)
    const chartId = unique ? id : `chart-${index + 1}-${crypto.randomUUID()}`
    seen.add(chartId)
    return [
      {
        id: chartId,
        open: typeof open === 'boolean' ? open : true,
        metrics: parseChartMetricIds(metrics),
        kinds: parseChartKinds(kinds),
        showEvents: typeof showEvents === 'boolean' ? showEvents : true,
      },
    ]
  })
  return charts.length > 0 ? charts : [legacy]
}

/** A new chart that starts with one metric of a topic that no chart shows yet. */
export function addChart(charts: readonly DashboardChartConfig[]): DashboardChartConfig[] {
  const shown = new Set(charts.flatMap((chart) => chart.metrics))
  const topic = chartMetricGroups.find((group) =>
    chartMetricsOfGroup(group).every((metric) => !shown.has(metric.id)),
  )
  const metric =
    (topic && chartMetricsOfGroup(topic)[0]) ??
    chartMetrics.find((candidate) => !shown.has(candidate.id)) ??
    chartMetricById(defaultChartMetricIds[0])
  return [
    ...charts,
    {
      id: crypto.randomUUID(),
      open: true,
      metrics: [metric?.id ?? 'track.distance'],
      kinds: {},
      showEvents: true,
    },
  ]
}

/** Removes a chart; the last remaining chart stays. */
export function removeChart(
  charts: readonly DashboardChartConfig[],
  id: string,
): DashboardChartConfig[] {
  return charts.length > 1 ? charts.filter((chart) => chart.id !== id) : [...charts]
}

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

export function parseDashboardPreferences(raw: string | null): DashboardPreferences {
  const { controlsOpen, cardsOpen } = asRecord(parseJson(raw))
  const { table } = asRecord(cardsOpen)
  return {
    controlsOpen: typeof controlsOpen === 'boolean' ? controlsOpen : null,
    cardsOpen: { table: typeof table === 'boolean' ? table : true },
  }
}

/** Reads the display settings, also from the preference formats that held them before. */
export function parseDashboardExtraValue(value: unknown): DashboardViewExtra {
  const { cardsOpen, charts, chartMetrics, chartKinds, trackMetric, tableWidth } = asRecord(value)
  const storedCards = asRecord(cardsOpen)
  return {
    charts: parseCharts(charts, {
      id: 'chart-1',
      open:
        typeof storedCards.chart === 'boolean'
          ? storedCards.chart
          : typeof storedCards.track === 'boolean'
            ? storedCards.track
            : true,
      metrics: Array.isArray(chartMetrics)
        ? parseChartMetricIds(chartMetrics)
        : parseChartMetricIds([`track.${parseTrackMetric(trackMetric)}`]),
      kinds: parseChartKinds(chartKinds),
      showEvents: true,
    }),
    tableWidth:
      typeof tableWidth === 'number' && Number.isFinite(tableWidth)
        ? clampTableWidth(tableWidth)
        : DASHBOARD_TABLE_WIDTH.default,
  }
}

export const parseDashboardExtra = (raw: string | null) => parseDashboardExtraValue(parseJson(raw))

function readPreferences(): DashboardPreferences {
  try {
    return parseDashboardPreferences(window.localStorage.getItem(DASHBOARD_PREFERENCES_STORAGE_KEY))
  } catch (error) {
    console.error('Could not restore dashboard preferences.', error)
    return defaultDashboardPreferences
  }
}

/** The remembered page choices and a setter that stores a change at once. */
export function useDashboardPreferences() {
  const [preferences, setPreferences] = useState(readPreferences)

  const updatePreferences = useCallback((change: Partial<DashboardPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...change }
      try {
        window.localStorage.setItem(DASHBOARD_PREFERENCES_STORAGE_KEY, JSON.stringify(next))
      } catch (error) {
        console.error('Could not save dashboard preferences.', error)
      }
      return next
    })
  }, [])

  return { preferences, updatePreferences }
}
