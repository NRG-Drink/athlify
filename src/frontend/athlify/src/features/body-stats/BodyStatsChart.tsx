import { Button, Flex } from '@chakra-ui/react'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { TrendChart, type TrendMarker } from '../../components/TrendChart'
import { useFormat } from '../../i18n/useFormat'
import { ChartMetricSelect } from '../dashboard/ChartMetricSelect'
import { DASHBOARD_CHART_HEIGHT, DashboardMetricCard } from '../dashboard/DashboardMetricCard'
import type { ChartKind } from '../dashboard/dashboardMetrics'
import { buildChartSeries, type SeriesSource } from '../dashboard/dashboardSeries'
import { useBucketLabels } from '../dashboard/useBucketLabels'
import type { ChartGrouping } from '../../lib/aggregate'
import { chartGroupings, type BodyStatsChartView } from './bodyStatsChartView'
import { bodyStatsMetrics, chartMetricIdOf, type BodyStatsMetricKey } from './bodyStatsMetrics'
import type { BodyStatsChartData } from './useBodyStatsChartRows'

export interface BodyStatsChartProps {
  /** The measurements the table lists, as loaded by `useBodyStatsChartRows`. */
  data: BodyStatsChartData & { retry: () => void }
  /** The same measurements as buckets. */
  view: BodyStatsChartView
  /** Key of the bucket that matches the table row under the pointer. */
  activeKey: string | undefined
  /** Called with the key of the hovered bucket, and with undefined when the pointer leaves. */
  onActiveKeyChange: (key: string | undefined) => void
  /** The measurements drawn; undefined while the stored choice is still loading. */
  metrics: readonly BodyStatsMetricKey[] | undefined
  onMetricsChange: (metrics: BodyStatsMetricKey[]) => void
  kinds: Readonly<Record<string, ChartKind>>
  onKindsChange: (kinds: Record<string, ChartKind>) => void
  /** The grouping the user picked, or null for the automatic one. */
  chosenGrouping: ChartGrouping | null
  onChosenGroupingChange: (grouping: ChartGrouping | null) => void
  open: boolean
  onOpenChange: (open: boolean) => void
}

const NO_ROWS: never[] = []
const NO_ACTIVITIES: SeriesSource['activities'] = new Map()
const NO_FITNESS: SeriesSource['fitness'] = new Map()
const NO_IDS: readonly string[] = []
const NO_KEYS: readonly BodyStatsMetricKey[] = []
const NO_MARKERS: readonly TrendMarker[] = []

/** Several measurements over time in one diagram, for the measurements the table currently lists. */
export function BodyStatsChart({
  data,
  view,
  activeKey,
  onActiveKeyChange,
  metrics,
  onMetricsChange,
  kinds,
  onKindsChange,
  chosenGrouping,
  onChosenGroupingChange,
  open,
  onOpenChange,
}: BodyStatsChartProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const labels = useBucketLabels()
  const rows = data.status === 'ready' ? data.rows : NO_ROWS
  const activeIndex = view.buckets.findIndex(({ key }) => key === activeKey)
  const changeActiveIndex = useCallback(
    (index: number | undefined) =>
      onActiveKeyChange(index === undefined ? undefined : view.buckets[index]?.key),
    [onActiveKeyChange, view.buckets],
  )
  const selectedIds = useMemo(() => (metrics ?? NO_KEYS).map(chartMetricIdOf), [metrics])

  const source = useMemo<SeriesSource>(
    () => ({ activities: NO_ACTIVITIES, fitness: NO_FITNESS, bodyStats: view.bodyStats }),
    [view],
  )
  const series = useMemo(
    () => buildChartSeries({ metrics: selectedIds, kinds }, source, (key) => t(key)),
    [selectedIds, kinds, source, t],
  )
  const buckets = useMemo(
    () =>
      view.buckets.map(({ key, start }, _index, all) => ({
        key,
        label: labels.axis(
          start,
          view.grouping,
          start.getFullYear() !== all[0].start.getFullYear() ||
            start.getFullYear() !== all[all.length - 1].start.getFullYear(),
        ),
      })),
    [view, labels],
  )

  const title = t('bodyStats.chart.title')
  const first = rows[0]
  const last = rows[rows.length - 1]
  const summary = first
    ? t('bodyStats.chart.summary', {
        title,
        metrics: series.map((entry) => entry.label).join(', '),
        fromDate: format.date(first.date),
        toDate: format.date(last.date),
        count: rows.length,
      })
    : t('bodyStats.chart.emptySummary', { title })

  const status = metrics === undefined ? 'loading' : data.status
  const lockedIds = selectedIds.length === 1 ? selectedIds : NO_IDS
  const changeMetrics = (ids: string[]) => {
    const keys = bodyStatsMetrics
      .filter(({ key }) => ids.includes(chartMetricIdOf(key)))
      .map(({ key }) => key)
    if (keys.length > 0) onMetricsChange(keys)
  }
  const toggleSeries = (id: string) => {
    if (selectedIds.length > 1) changeMetrics(selectedIds.filter((selectedId) => selectedId !== id))
  }

  return (
    <DashboardMetricCard
      title={`${title} (${t(`dashboard.grouping.${view.grouping}`)})`}
      status={status}
      open={open}
      onOpenChange={onOpenChange}
      onRetry={data.retry}
      controls={
        <Flex align="center" wrap="wrap" gap="2">
          <Flex role="group" aria-label={t('bodyStats.chart.grouping')} wrap="wrap" gap="1">
            {[null, ...chartGroupings].map((grouping) => {
              const allowed = grouping === null || view.allowedGroupings.includes(grouping)
              const pressed =
                grouping === null
                  ? view.grouping === view.autoGrouping && chosenGrouping === null
                  : grouping === chosenGrouping && view.grouping === grouping
              return (
                <Button
                  key={grouping ?? 'auto'}
                  size="xs"
                  variant={pressed ? 'solid' : 'outline'}
                  aria-pressed={pressed}
                  disabled={!allowed}
                  title={allowed ? undefined : t('bodyStats.chart.groupingTooLong')}
                  onClick={() => onChosenGroupingChange(grouping)}
                >
                  {grouping === null
                    ? t('bodyStats.chart.groupingAuto')
                    : t(`dashboard.grouping.${grouping}`)}
                </Button>
              )
            })}
          </Flex>
          <ChartMetricSelect
            label={t('bodyStats.chart.metricGroup')}
            options={bodyStatsMetrics.map(({ key, labelKey }) => ({
              id: chartMetricIdOf(key),
              label: t(labelKey),
            }))}
            value={selectedIds}
            onChange={changeMetrics}
            lockedIds={lockedIds}
            kindOf={(id) => kinds[id] ?? 'line'}
            onKindChange={(id, kind) => onKindsChange({ ...kinds, [id]: kind })}
          />
        </Flex>
      }
      note={t('bodyStats.chart.note')}
      failedMessage={t('bodyStats.loadFailed')}
    >
      <TrendChart
        buckets={buckets}
        series={series}
        markers={NO_MARKERS}
        summary={summary}
        emptyMessage={t('bodyStats.chart.empty')}
        height={DASHBOARD_CHART_HEIGHT}
        onToggleSeries={toggleSeries}
        snapToValues={view.grouping === 'hour'}
        activeIndex={activeIndex < 0 ? undefined : activeIndex}
        onActiveIndexChange={changeActiveIndex}
      />
    </DashboardMetricCard>
  )
}
