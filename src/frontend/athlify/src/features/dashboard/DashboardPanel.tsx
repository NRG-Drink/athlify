import { Box, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { TrendChart, type TrendSeries } from '../../components/TrendChart'
import { useFormat } from '../../i18n/useFormat'
import { dateFromKey } from '../../lib/period'
import { bodyStatsMetrics, parseMetric } from '../body-stats/bodyStatsMetrics'
import type { ValueDomain } from './dashboardCompare'
import { DASHBOARD_CHART_HEIGHT, DashboardMetricCard } from './DashboardMetricCard'
import { parseTrackMetric, trackMetrics } from './dashboardMetrics'
import type { DashboardCard, DashboardPreferences } from './dashboardPreferences'
import { DashboardTable } from './DashboardTable'
import { ALL_SINCE } from './useDashboardPageState'
import type { DashboardRangeResult } from './useDashboardRange'

/** The y-axis ranges shared with the other panel, one per chart. */
export interface DashboardPanelDomains {
  track?: ValueDomain
  fitness?: ValueDomain
  body?: ValueDomain
}

/** Marks a panel as one of the compared ranges. */
export interface DashboardPanelCompare {
  /** Accessible name and visible title of the panel, e.g. "Range B". */
  title: string
  domains: DashboardPanelDomains
}

interface DashboardPanelProps {
  result: DashboardRangeResult
  preferences: DashboardPreferences
  onPreferencesChange: (change: Partial<DashboardPreferences>) => void
  /** Set in compare mode; a single panel has no title and scales to its own data. */
  compare?: DashboardPanelCompare
}

export function DashboardPanel({
  result,
  preferences,
  onPreferencesChange,
  compare,
}: DashboardPanelProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const { activities, bodyStats, view, buckets, markers } = result

  const setCardOpen = (card: DashboardCard, open: boolean) =>
    onPreferencesChange({ cardsOpen: { ...preferences.cardsOpen, [card]: open } })

  const first = view.buckets[0]
  const last = view.buckets[view.buckets.length - 1]
  const eventCount = result.eventsReady ? view.markers.length : 0
  const summaryFor = (title: string, series: readonly TrendSeries[]) =>
    first && last && series.some((entry) => entry.values.size > 0)
      ? t('dashboard.chart.summary', {
          title,
          fromDate: format.date(first.start),
          toDate: format.date(last.start),
          count: series[0].values.size,
          events: eventCount,
        })
      : t('dashboard.chart.emptySummary', { title })
  const eventNote =
    eventCount > 0 ? t('dashboard.chart.eventsNote', { count: eventCount }) : undefined
  const empty = result.tableRows !== undefined && !view.hasData
  const rangeStart = result.range.from === ALL_SINCE ? first?.start : dateFromKey(result.range.from)
  const rangeText = t('dashboard.compare.rangeDates', {
    fromDate: rangeStart ? format.date(rangeStart) : '',
    toDate: format.date(dateFromKey(result.range.to)),
  })

  return (
    <Stack
      as={compare ? 'section' : undefined}
      aria-label={compare ? `${compare.title}: ${rangeText}` : undefined}
      gap="6"
      minW="0"
    >
      {compare && (
        <Box>
          <Text fontWeight="semibold">{compare.title}</Text>
          <Text fontSize="sm" color="fg.muted">
            {rangeText}
          </Text>
          {empty && (
            <Text role="status" fontSize="sm" color="fg.muted" mt="2">
              {t('dashboard.compare.emptyRange')}
            </Text>
          )}
        </Box>
      )}

      <DashboardMetricCard
        title={t('dashboard.track.title')}
        status={activities.status}
        open={preferences.cardsOpen.track}
        onOpenChange={(open) => setCardOpen('track', open)}
        onRetry={activities.retry}
        metrics={trackMetrics.map(({ key, labelKey }) => ({ key, label: t(labelKey) }))}
        metric={preferences.trackMetric}
        onMetricChange={(key) => onPreferencesChange({ trackMetric: parseTrackMetric(key) })}
        note={eventNote}
      >
        <TrendChart
          buckets={buckets}
          series={result.trackSeries}
          markers={markers}
          summary={summaryFor(t('dashboard.track.title'), result.trackSeries)}
          emptyMessage={t('dashboard.track.empty')}
          height={DASHBOARD_CHART_HEIGHT}
          yDomain={compare?.domains.track}
        />
      </DashboardMetricCard>

      <DashboardMetricCard
        title={t('dashboard.fitness.title')}
        status={activities.status}
        open={preferences.cardsOpen.fitness}
        onOpenChange={(open) => setCardOpen('fitness', open)}
        onRetry={activities.retry}
        note={t('dashboard.fitness.note')}
      >
        <TrendChart
          buckets={buckets}
          series={result.fitnessSeries}
          markers={markers}
          summary={summaryFor(t('dashboard.fitness.title'), result.fitnessSeries)}
          emptyMessage={t('dashboard.fitness.empty')}
          height={DASHBOARD_CHART_HEIGHT}
          yDomain={compare?.domains.fitness}
        />
      </DashboardMetricCard>

      <DashboardMetricCard
        title={t('dashboard.body.title')}
        status={bodyStats.status}
        open={preferences.cardsOpen.body}
        onOpenChange={(open) => setCardOpen('body', open)}
        onRetry={bodyStats.retry}
        metrics={bodyStatsMetrics.map(({ key, labelKey }) => ({ key, label: t(labelKey) }))}
        metric={preferences.bodyMetric}
        onMetricChange={(key) => onPreferencesChange({ bodyMetric: parseMetric(key) })}
        note={t('dashboard.body.note')}
      >
        <TrendChart
          buckets={buckets}
          series={result.bodySeries}
          markers={markers}
          summary={summaryFor(t('dashboard.body.title'), result.bodySeries)}
          emptyMessage={t('dashboard.body.empty')}
          height={DASHBOARD_CHART_HEIGHT}
          yDomain={compare?.domains.body}
        />
      </DashboardMetricCard>

      {result.tableRows && (
        <DashboardTable
          rows={result.tableRows}
          open={preferences.cardsOpen.table}
          onOpenChange={(open) => setCardOpen('table', open)}
        />
      )}
    </Stack>
  )
}
