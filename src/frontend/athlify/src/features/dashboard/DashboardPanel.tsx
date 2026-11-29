import { Box, Grid, Stack, Text } from '@chakra-ui/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { TrendChart, type TrendSeries } from '../../components/TrendChart'
import { useFormat } from '../../i18n/useFormat'
import { dateFromKey } from '../../lib/period'
import { bodyStatsMetrics, parseMetric } from '../body-stats/bodyStatsMetrics'
import { bucketIndexOf, type ValueDomain } from './dashboardCompare'
import { DASHBOARD_CHART_HEIGHT, DashboardMetricCard } from './DashboardMetricCard'
import { parseTrackMetric, trackMetrics } from './dashboardMetrics'
import type { DashboardCard, DashboardPreferences } from './dashboardPreferences'
import { DashboardSplitter } from './DashboardSplitter'
import { DashboardTable } from './DashboardTable'
import { ALL_SINCE, type DashboardLayout } from './useDashboardPageState'
import type { DashboardRangeResult } from './useDashboardRange'
import type { TableSync } from './useTableSync'

/**
 * Rows of a compared panel: date header, Track, Fitness, Body and table. Both panels place them on
 * the rows of one shared grid, so the matching parts always have the same height side by side.
 */
export const DASHBOARD_PANEL_ROWS = 5

/** The y-axis ranges shared with the other panel, one per chart. */
export interface DashboardPanelDomains {
  track?: ValueDomain
  fitness?: ValueDomain
  body?: ValueDomain
}

/** Marks a panel as one of the compared ranges. */
export interface DashboardPanelCompare {
  /** Accessible name of the panel, e.g. "Range B"; the visible header shows only its dates. */
  title: string
  domains: DashboardPanelDomains
  /** Keeps the panel's table in step with the other panel's table. */
  tableSync: { tableId: string; channel: TableSync }
}

interface DashboardPanelProps {
  result: DashboardRangeResult
  preferences: DashboardPreferences
  onPreferencesChange: (change: Partial<DashboardPreferences>) => void
  /** Set in compare mode; a single panel has no title and scales to its own data. */
  compare?: DashboardPanelCompare
  /** Key of this panel's bucket that matches the bucket hovered anywhere on the page. */
  activeKey: string | undefined
  /** Called with the key of the bucket hovered in this panel, and undefined when it is left. */
  onActiveKeyChange: (key: string | undefined) => void
  /** Columns repeat the charts per range; rows put the table left of the stacked charts. */
  layout: DashboardLayout
}

export function DashboardPanel({
  result,
  preferences,
  onPreferencesChange,
  compare,
  activeKey,
  onActiveKeyChange,
  layout,
}: DashboardPanelProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const { activities, bodyStats, view, buckets, markers } = result
  const activeIndex = bucketIndexOf(view.buckets, activeKey)
  const changeActiveIndex = useCallback(
    (index: number | undefined) =>
      onActiveKeyChange(index === undefined ? undefined : view.buckets[index]?.key),
    [onActiveKeyChange, view.buckets],
  )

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
  const empty = result.tableRows !== undefined && !view.hasData
  const rangeStart = result.range.from === ALL_SINCE ? first?.start : dateFromKey(result.range.from)
  const rangeText = t('dashboard.compare.rangeDates', {
    fromDate: rangeStart ? format.date(rangeStart) : '',
    toDate: format.date(dateFromKey(result.range.to)),
  })

  const emptyHint = empty && (
    <Text role="status" fontSize="sm" color="fg.muted">
      {t('dashboard.compare.emptyRange')}
    </Text>
  )

  const header = compare && (
    <Stack gap="2">
      <Text fontFamily="heading" fontWeight="semibold" fontSize={{ base: 'xl', md: '2xl' }}>
        {rangeText}
      </Text>
      {emptyHint}
    </Stack>
  )

  const charts = (
    <>
      <DashboardMetricCard
        title={t('dashboard.track.title')}
        status={activities.status}
        open={preferences.cardsOpen.track}
        onOpenChange={(open) => setCardOpen('track', open)}
        onRetry={activities.retry}
        metrics={trackMetrics.map(({ key, labelKey }) => ({ key, label: t(labelKey) }))}
        metric={preferences.trackMetric}
        onMetricChange={(key) => onPreferencesChange({ trackMetric: parseTrackMetric(key) })}
      >
        <TrendChart
          buckets={buckets}
          series={result.trackSeries}
          markers={markers}
          summary={summaryFor(t('dashboard.track.title'), result.trackSeries)}
          emptyMessage={t('dashboard.track.empty')}
          height={DASHBOARD_CHART_HEIGHT}
          activeIndex={activeIndex}
          onActiveIndexChange={changeActiveIndex}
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
          activeIndex={activeIndex}
          onActiveIndexChange={changeActiveIndex}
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
          activeIndex={activeIndex}
          onActiveIndexChange={changeActiveIndex}
          yDomain={compare?.domains.body}
        />
      </DashboardMetricCard>
    </>
  )

  const table = (fill: boolean, title?: string) =>
    result.tableRows && (
      <DashboardTable
        rows={result.tableRows}
        open={preferences.cardsOpen.table}
        onOpenChange={(open) => setCardOpen('table', open)}
        activeKey={activeKey}
        onActiveKeyChange={onActiveKeyChange}
        sync={compare?.tableSync}
        fill={fill}
        title={title}
      />
    )

  const sectionProps = {
    as: compare ? ('section' as const) : undefined,
    'aria-label': compare ? `${compare.title}: ${rangeText}` : undefined,
    minW: '0',
  }

  if (layout === 'rows') {
    const tableOpen = preferences.cardsOpen.table && result.tableRows !== undefined
    return (
      <Stack {...sectionProps} gap="4">
        {compare && emptyHint}
        <Grid
          data-layout="rows"
          columnGap="1"
          rowGap="4"
          templateColumns={{
            base: 'minmax(0, 1fr)',
            lg: tableOpen
              ? `minmax(0, ${preferences.tableWidth}fr) auto minmax(0, ${100 - preferences.tableWidth}fr)`
              : 'minmax(0, 1fr)',
          }}
        >
          <Box minW="0">{table(tableOpen, compare ? rangeText : undefined)}</Box>
          {tableOpen && (
            <DashboardSplitter
              value={preferences.tableWidth}
              onChange={(tableWidth) => onPreferencesChange({ tableWidth })}
            />
          )}
          <Stack gap="6" minW="0">
            {charts}
          </Stack>
        </Grid>
      </Stack>
    )
  }

  return (
    <Stack
      {...sectionProps}
      gap="6"
      {...(compare && {
        display: 'grid',
        gridTemplateRows: 'subgrid',
        gridRow: `span ${DASHBOARD_PANEL_ROWS}`,
      })}
    >
      {header}
      {charts}
      {table(false)}
    </Stack>
  )
}
