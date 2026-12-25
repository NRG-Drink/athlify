import { Button, Checkbox, Flex } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus, LuX } from 'react-icons/lu'
import { TrendChart, type TrendMarker } from '../../components/TrendChart'
import { useFormat } from '../../i18n/useFormat'
import { ChartMetricSelect } from './ChartMetricSelect'
import type { ValueDomains } from './dashboardCompare'
import { DASHBOARD_CHART_HEIGHT, DashboardMetricCard } from './DashboardMetricCard'
import {
  chartMetricById,
  chartMetricGroups,
  chartMetricsOfGroup,
  parseChartMetricIds,
  type ChartMetricGroup,
} from './dashboardMetrics'
import type { DashboardChartConfig } from './dashboardPreferences'
import { neededBodyStatsFields } from './neededBodyStatsFields'
import { buildChartSeries } from './dashboardSeries'
import type { DashboardRangeResult } from './useDashboardRange'

const NO_IDS: readonly string[] = []
const NO_MARKERS: readonly TrendMarker[] = []

interface DashboardChartCardProps {
  config: DashboardChartConfig
  /** Position of the chart; shown in the title when there are several charts. */
  number: number
  numbered: boolean
  result: DashboardRangeResult
  /** The y-axis range of each unit, shared with the other compared panel. */
  domains?: ValueDomains
  activeIndex: number | undefined
  onActiveIndexChange: (index: number | undefined) => void
  onChange: (change: Partial<DashboardChartConfig>) => void
  /** Set on the last chart only. */
  onAdd?: () => void
  /** Set while there is more than one chart. */
  onRemove?: () => void
}

/** One chart card of the Dashboard with its own metric selection. */
export function DashboardChartCard({
  config,
  number,
  numbered,
  result,
  domains,
  activeIndex,
  onActiveIndexChange,
  onChange,
  onAdd,
  onRemove,
}: DashboardChartCardProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const { activities, bodyStats, view, buckets } = result
  const markers = config.showEvents ? result.markers : NO_MARKERS
  const title = numbered
    ? t('dashboard.chart.titleNumbered', { number })
    : t('dashboard.chart.title')
  const series = useMemo(() => buildChartSeries(config, view, (key) => t(key)), [config, view, t])

  const first = view.buckets[0]
  const last = view.buckets[view.buckets.length - 1]
  const summary =
    first && last && series.some((entry) => entry.values.size > 0)
      ? t('dashboard.chart.summary', {
          title,
          fromDate: format.date(first.start),
          toDate: format.date(last.start),
          count: series[0].values.size,
          events: markers.length,
        })
      : t('dashboard.chart.emptySummary', { title })

  const selectedIds = config.metrics
  const lockedIds = selectedIds.length === 1 ? selectedIds : NO_IDS
  const changeGroupMetrics = (group: ChartMetricGroup, groupIds: string[]) => {
    const others = selectedIds.filter((id) => chartMetricById(id)?.group !== group)
    if (others.length + groupIds.length === 0) return
    onChange({ metrics: parseChartMetricIds([...others, ...groupIds]) })
  }
  const toggleSeries = (id: string) => {
    if (selectedIds.length > 1) {
      onChange({ metrics: selectedIds.filter((selected) => selected !== id) })
    }
  }
  const awaitsValues = neededBodyStatsFields([config], []).some(
    (field) => !result.loadedBodyFields.includes(field),
  )
  const status =
    activities.status === 'failed' || bodyStats.status === 'failed'
      ? 'failed'
      : activities.status === 'loading' || bodyStats.status === 'loading' || awaitsValues
        ? 'loading'
        : 'ready'

  return (
    <DashboardMetricCard
      title={title}
      status={status}
      busy={result.refreshing}
      open={config.open}
      onOpenChange={(open) => onChange({ open })}
      onRetry={() => {
        if (activities.status === 'failed') activities.retry()
        if (bodyStats.status === 'failed') bodyStats.retry()
      }}
      controls={
        <Flex wrap="wrap" gap="2">
          <Checkbox.Root
            size="sm"
            colorPalette="brand"
            checked={config.showEvents}
            onCheckedChange={(details) => onChange({ showEvents: details.checked === true })}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control
              borderColor="fg.muted"
              _checked={{ bg: 'colorPalette.solid', borderColor: 'colorPalette.solid' }}
            >
              <Checkbox.Indicator color="colorPalette.contrast" />
            </Checkbox.Control>
            <Checkbox.Label>{t('dashboard.chart.showEvents')}</Checkbox.Label>
          </Checkbox.Root>
          <Flex
            role="group"
            aria-label={t('dashboard.chart.metrics', { title })}
            wrap="wrap"
            gap="2"
          >
            {chartMetricGroups.map((group) => (
              <ChartMetricSelect
                key={group}
                label={t(`dashboard.${group}.title`)}
                options={chartMetricsOfGroup(group).map(({ id, labelKey, unit }) => ({
                  id,
                  label: group === 'fitness' ? `${t(labelKey)} (${unit})` : t(labelKey),
                }))}
                value={selectedIds.filter((id) => chartMetricById(id)?.group === group)}
                onChange={(ids) => changeGroupMetrics(group, ids)}
                lockedIds={lockedIds}
                kindOf={(id) => config.kinds[id] ?? chartMetricById(id)?.defaultKind ?? 'line'}
                onKindChange={(id, kind) => onChange({ kinds: { ...config.kinds, [id]: kind } })}
              />
            ))}
          </Flex>
          {onAdd && (
            <Button
              size="sm"
              variant="outline"
              aria-label={t('dashboard.chart.addLabel')}
              onClick={onAdd}
            >
              <LuPlus aria-hidden />
              {t('dashboard.chart.add')}
            </Button>
          )}
          {onRemove && (
            <Button
              size="sm"
              variant="outline"
              aria-label={t('dashboard.chart.removeLabel', { title })}
              onClick={onRemove}
            >
              <LuX aria-hidden />
              {t('dashboard.chart.remove')}
            </Button>
          )}
        </Flex>
      }
      note={t('dashboard.chart.note')}
    >
      <TrendChart
        buckets={buckets}
        series={series}
        markers={markers}
        summary={summary}
        emptyMessage={t('dashboard.chart.empty')}
        height={DASHBOARD_CHART_HEIGHT}
        activeIndex={activeIndex}
        onActiveIndexChange={onActiveIndexChange}
        onToggleSeries={toggleSeries}
        yDomain={domains}
      />
    </DashboardMetricCard>
  )
}
