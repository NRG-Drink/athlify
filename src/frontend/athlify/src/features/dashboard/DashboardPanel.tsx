import { LuColumns3 } from 'react-icons/lu'
import { DisplayButton } from '../../components/view-bar/DisplayButton'
import { Box, Grid, Stack, Text } from '@chakra-ui/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { PageErrorState } from '../../components/Page'
import { useFormat } from '../../i18n/useFormat'
import { dateFromKey } from '../../lib/period'
import { bucketIndexOf, dashboardPanelRows, type ValueDomains } from './dashboardCompare'
import { DashboardChartCard } from './DashboardChartCard'
import {
  addChart,
  removeChart,
  type DashboardCard,
  type DashboardChartConfig,
  type DashboardPreferences,
} from './dashboardPreferences'
import type { DashboardLayout } from './dashboardUrlFormat'
import { DashboardSplitter } from './DashboardSplitter'
import { DashboardColumnChoices } from './DashboardColumnChoices'
import { DashboardTable } from './DashboardTable'
import type { DashboardDisplay } from './useDashboardDisplay'
import { ALL_SINCE } from './useDashboardPageState'
import type { DashboardRangeResult } from './useDashboardRange'
import type { TableSync } from './useTableSync'
import type { SortList } from '../../lib/sort'

/** Marks a panel as one of the compared ranges. */
export interface DashboardPanelCompare {
  /** Accessible name of the panel, e.g. "Range B"; the visible header shows only its dates. */
  title: string
  /** The y-axis range of each unit per chart id, shared with the other panel. */
  domains: Readonly<Record<string, ValueDomains>>
  /** Keeps the panel's table in step with the other panel's table. */
  tableSync: { tableId: string; channel: TableSync }
}

interface DashboardPanelProps {
  result: DashboardRangeResult
  preferences: DashboardPreferences
  onPreferencesChange: (change: Partial<DashboardPreferences>) => void
  /** Columns, charts and table width, shared by both compared panels. */
  display: DashboardDisplay
  sort: SortList
  onSortChange: (sort: SortList) => void
  /** Set in compare mode; a single panel has no title and scales to its own data. */
  compare?: DashboardPanelCompare
  /** Key of this panel's bucket that matches the bucket hovered anywhere on the page. */
  activeKey: string | undefined
  /** Called with the key of the bucket hovered in this panel, and undefined when it is left. */
  onActiveKeyChange: (key: string | undefined) => void
  /** Columns repeat the charts per range; rows put the table left of the stacked charts. */
  layout: DashboardLayout
  /** The full screen view: the table without its charts. */
  tableOnly?: boolean
}

export function DashboardPanel({
  result,
  preferences,
  onPreferencesChange,
  display,
  sort,
  onSortChange,
  compare,
  activeKey,
  onActiveKeyChange,
  layout,
  tableOnly = false,
}: DashboardPanelProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const { view } = result
  const activeIndex = bucketIndexOf(view.buckets, activeKey)
  const changeActiveIndex = useCallback(
    (index: number | undefined) =>
      onActiveKeyChange(index === undefined ? undefined : view.buckets[index]?.key),
    [onActiveKeyChange, view.buckets],
  )

  const setCardOpen = (card: DashboardCard, open: boolean) =>
    onPreferencesChange({ cardsOpen: { ...preferences.cardsOpen, [card]: open } })

  const first = view.buckets[0]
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

  const eventsNotice = result.events.status === 'failed' && (
    <PageErrorState message={t('dashboard.eventsFailed')} onRetry={result.events.retry} />
  )
  const dataFailed = result.activities.status === 'failed' || result.bodyStats.status === 'failed'

  const header = compare && (
    <Stack gap="2">
      <Text fontFamily="heading" fontWeight="semibold" fontSize={{ base: 'xl', md: '2xl' }}>
        {rangeText}
      </Text>
      {eventsNotice}
      {emptyHint}
    </Stack>
  )

  const { charts: chartConfigs, tableWidth: shownTableWidth } = display.extra
  const changeChart = (id: string, change: Partial<DashboardChartConfig>) =>
    display.setExtra({
      charts: chartConfigs.map((chart) => (chart.id === id ? { ...chart, ...change } : chart)),
    })
  const charts = (
    <>
      {chartConfigs.map((chart, index) => (
        <DashboardChartCard
          key={chart.id}
          config={chart}
          number={index + 1}
          numbered={chartConfigs.length > 1}
          result={result}
          domains={compare?.domains[chart.id]}
          activeIndex={activeIndex}
          onActiveIndexChange={changeActiveIndex}
          onChange={(change) => changeChart(chart.id, change)}
          onAdd={
            index === chartConfigs.length - 1
              ? () => display.setExtra({ charts: addChart(chartConfigs) })
              : undefined
          }
          onRemove={
            chartConfigs.length > 1
              ? () => display.setExtra({ charts: removeChart(chartConfigs, chart.id) })
              : undefined
          }
        />
      ))}
    </>
  )

  const table = (fill: boolean, title?: string) =>
    !dataFailed && (
      <DashboardTable
        rows={result.tableRows}
        busy={result.refreshing}
        open={tableOnly || preferences.cardsOpen.table}
        fullScreen={tableOnly}
        onOpenChange={(open) => setCardOpen('table', open)}
        activeKey={activeKey}
        onActiveKeyChange={onActiveKeyChange}
        columns={display.columns}
        onColumnsChange={display.setColumns}
        sort={sort}
        onSortChange={onSortChange}
        sync={compare?.tableSync}
        fill={fill}
        title={title}
        columnPicker={
          <DisplayButton
            label={t('viewBar.columns')}
            icon={<LuColumns3 aria-hidden />}
            content={
              <DashboardColumnChoices display={display} onResetSort={() => onSortChange([])} />
            }
          />
        }
      />
    )

  const sectionProps = {
    as: compare ? ('section' as const) : undefined,
    'aria-label': compare ? `${compare.title}: ${rangeText}` : undefined,
    minW: '0',
  }

  if (tableOnly) {
    return (
      <Stack {...sectionProps} gap="2">
        {compare ? header : eventsNotice}
        {dataFailed && (
          <PageErrorState
            onRetry={() => {
              for (const source of [result.activities, result.bodyStats]) {
                if (source.status === 'failed') source.retry()
              }
            }}
          />
        )}
        {table(false, compare ? rangeText : undefined)}
      </Stack>
    )
  }

  if (layout === 'rows') {
    const tableOpen = preferences.cardsOpen.table && !dataFailed
    return (
      <Stack {...sectionProps} gap="4">
        {eventsNotice}
        {compare && emptyHint}
        <Grid
          data-layout="rows"
          columnGap="1"
          rowGap="4"
          templateColumns={{
            base: 'minmax(0, 1fr)',
            lg: tableOpen
              ? `minmax(0, ${shownTableWidth}fr) auto minmax(0, ${100 - shownTableWidth}fr)`
              : 'minmax(0, 1fr)',
          }}
        >
          <Box minW="0">{table(tableOpen, compare ? rangeText : undefined)}</Box>
          {tableOpen && (
            <DashboardSplitter
              value={shownTableWidth}
              onChange={(tableWidth) => display.setExtra({ tableWidth })}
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
        gridRow: `span ${dashboardPanelRows(chartConfigs.length)}`,
      })}
    >
      {compare ? header : eventsNotice}
      {charts}
      {table(false)}
    </Stack>
  )
}
