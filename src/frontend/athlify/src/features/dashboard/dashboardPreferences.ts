import { useCallback, useMemo, useState } from 'react'
import { useSavedViewControls } from '../../components/saved-views/useSavedViewControls'
import {
  useSavedViews,
  type SavedViewCodec,
  type SavedViewControls,
  type StoredSavedView,
} from '../../components/saved-views/useSavedViews'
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
import type { KnownActivityIds } from '../activities/activityFilters'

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

export interface DashboardPreferences {
  /** Whether the filter panel above the charts is expanded. */
  controlsOpen: boolean
  /** Which panels are expanded. */
  cardsOpen: Record<DashboardCard, boolean>
  /** The chart cards in display order; never empty. */
  charts: DashboardChartConfig[]
  /** Share of a row, in percent, that the table takes next to the charts in the stacked layout. */
  tableWidth: number
}

export const defaultDashboardPreferences: DashboardPreferences = {
  controlsOpen: true,
  cardsOpen: { table: true },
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

export function parseDashboardPreferences(raw: string | null): DashboardPreferences {
  if (!raw) return defaultDashboardPreferences
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return defaultDashboardPreferences
    const { controlsOpen, cardsOpen, charts, chartMetrics, chartKinds, trackMetric, tableWidth } =
      value as Record<string, unknown>
    const storedCards = (
      typeof cardsOpen === 'object' && cardsOpen !== null ? cardsOpen : {}
    ) as Record<string, unknown>
    return {
      controlsOpen:
        typeof controlsOpen === 'boolean' ? controlsOpen : defaultDashboardPreferences.controlsOpen,
      cardsOpen: {
        table: typeof storedCards.table === 'boolean' ? storedCards.table : true,
      },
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
  } catch {
    return defaultDashboardPreferences
  }
}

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

/** The stored payload of a preset: the URL parameters of the filters. */
export interface DashboardViewData {
  search: string
}

/** A saved preset: a name and the URL parameters of the filters. */
export type DashboardView = StoredSavedView<DashboardViewData>

export const dashboardViewCodec: SavedViewCodec<DashboardViewData> = {
  version: 1,
  parse: (data) =>
    typeof data === 'object' &&
    data !== null &&
    typeof (data as { search?: unknown }).search === 'string'
      ? { search: (data as { search: string }).search }
      : null,
  serialize: ({ search }) => ({ search }),
}

/** A preset's search without deleted types and tags, to compare it with the current search. */
function withoutDeletedIds(search: string, known: KnownActivityIds | undefined) {
  const params = new URLSearchParams(search)
  let changed = false
  for (const [param, existing] of [
    ['type', known?.typeIds],
    ['tag', known?.tagIds],
  ] as const) {
    const ids = params.getAll(param)
    if (!existing || ids.every((id) => existing.has(id))) continue
    changed = true
    params.delete(param)
    for (const id of ids.filter((value) => existing.has(value))) params.append(param, id)
  }
  return changed ? params.toString() : search
}

/**
 * The user's saved presets as the controls of the preset picker: `search` is the current URL
 * search of the filters, and `applySearch` replaces it with a preset's.
 */
export function useDashboardViews(
  search: string,
  applySearch: (search: string) => void,
  known?: KnownActivityIds,
): SavedViewControls<DashboardView> {
  const savedViews = useSavedViews('DASHBOARD', dashboardViewCodec)
  const current = useMemo(() => ({ search }), [search])
  const apply = useCallback((view: DashboardView) => applySearch(view.search), [applySearch])
  const clear = useCallback(() => applySearch(''), [applySearch])
  const matches = useCallback(
    (view: DashboardView) => withoutDeletedIds(view.search, known) === search,
    [known, search],
  )

  return useSavedViewControls({
    savedViews,
    current,
    matches,
    apply,
    clear,
    storageKey: DASHBOARD_VIEW_STORAGE_KEY,
  })
}
