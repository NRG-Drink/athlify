import { Button, Stack } from '@chakra-ui/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuActivity, LuPlus } from 'react-icons/lu'
import type { ChartGrouping } from '../../lib/aggregate'
import type { GridPageExtra } from '../../components/ag-grid/useGridPageState'
import { Page, PageEmptyState } from '../../components/Page'
import { GridViewBar } from '../../components/ag-grid/GridViewBar'
import { useFetchKey } from '../../relay/useFetchKey'
import { BodyStatsChart } from './BodyStatsChart'
import { buildBodyStatsChartView } from './bodyStatsChartView'
import { chartMetricIdOf, defaultMetricKeys } from './bodyStatsMetrics'
import type { BodyStatsChartSelection } from './BodyStatsGridState'
import { newMeasurementInput } from './bodyStatsForm'
import { BodyStatsGrid } from './BodyStatsGrid'
import { getGridQuery } from './BodyStatsGridQuery'
import { bodyStatsToolbarColumnIds } from './BodyStatsGridState'
import type { BodyStatsRow } from './BodyStatsGridTypes'
import { useBodyStatsChartRows } from './useBodyStatsChartRows'
import { BODY_STATS_METRIC_PARAM, useBodyStatsChartMetrics } from './useBodyStatsChartMetrics'
import { BODY_STATS_GROUPING_PARAM, useBodyStatsChartGrouping } from './useBodyStatsChartGrouping'
import { useBodyStatsOverview } from './useBodyStatsOverview'
import { useBodyStatsPreferences } from './bodyStatsPreferences'
import { useBodyStatsMutations } from './useBodyStatsMutations'
import { useBodyStatsPageState } from './useBodyStatsPageState'

const NO_FIELDS: never[] = []

/** A selection as text, with the default chart type filled in, so two selections compare by what they show. */
const selectionKey = ({ metrics, kinds, grouping }: BodyStatsChartSelection) =>
  JSON.stringify([metrics.map((key) => [key, kinds[chartMetricIdOf(key)] ?? 'line']), grouping])

interface ContentProps {
  refreshKey: number
  onDataChanged: () => void
}

function BodyStatsContent({ refreshKey, onDataChanged }: ContentProps) {
  const { t } = useTranslation()
  const overview = useBodyStatsOverview(refreshKey)
  const [gridRefreshVersion, setGridRefreshVersion] = useState(0)
  const [createdRow, setCreatedRow] = useState<BodyStatsRow | null>(null)
  const mutations = useBodyStatsMutations()
  const { preferences, updatePreferences } = useBodyStatsPreferences()
  const chartMetrics = useBodyStatsChartMetrics()
  const { metrics, setMetrics } = chartMetrics
  const { chartKinds } = preferences
  const rememberGrouping = useCallback(
    (chartGrouping: ChartGrouping | null) => updatePreferences({ chartGrouping }),
    [updatePreferences],
  )
  const grouping = useBodyStatsChartGrouping(preferences.chartGrouping, rememberGrouping)
  const chartSelection = useMemo<GridPageExtra<BodyStatsChartSelection>>(
    () => ({
      value: metrics && {
        metrics: [...metrics],
        kinds: Object.fromEntries(
          metrics.flatMap((key) => {
            const kind = chartKinds[chartMetricIdOf(key)]
            return kind ? [[chartMetricIdOf(key), kind]] : []
          }),
        ),
        grouping: grouping.chosen,
      },
      matches: (saved, current) => selectionKey(saved) === selectionKey(current),
      apply: (saved, params) => {
        setMetrics(saved.metrics, params)
        updatePreferences({ chartKinds: saved.kinds, chartGrouping: saved.grouping })
        params.delete(BODY_STATS_GROUPING_PARAM)
      },
      reset: (params) => {
        setMetrics(defaultMetricKeys, params)
        updatePreferences({ chartKinds: {}, chartGrouping: null })
        params.delete(BODY_STATS_METRIC_PARAM)
        params.delete(BODY_STATS_GROUPING_PARAM)
      },
    }),
    [metrics, chartKinds, grouping.chosen, setMetrics, updatePreferences],
  )
  const state = useBodyStatsPageState(chartSelection)
  const chartWhere = useMemo(
    () => getGridQuery([], state.filterModel, state.where).where,
    [state.filterModel, state.where],
  )
  const chartData = useBodyStatsChartRows(
    chartWhere,
    preferences.chartOpen ? metrics : NO_FIELDS,
    refreshKey,
  )
  const chartRows = chartData.rows
  const chartView = useMemo(
    () => buildBodyStatsChartView(chartRows, grouping.chosen),
    [chartRows, grouping.chosen],
  )
  const [activeKey, setActiveKey] = useState<string>()

  const createMeasurement = () =>
    mutations.add(newMeasurementInput(overview.latestValues), {
      onSuccess: (created) => {
        setCreatedRow(created)
        setGridRefreshVersion((version) => version + 1)
        onDataChanged()
      },
    })

  return (
    <Stack gap="4">
      {overview.isEmpty && (
        <PageEmptyState
          icon={LuActivity}
          title={t('bodyStats.empty.title')}
          message={t('bodyStats.empty.message')}
          action={
            <Button onClick={createMeasurement} loading={mutations.isSaving}>
              <LuPlus aria-hidden />
              {t('bodyStats.empty.action')}
            </Button>
          }
        />
      )}

      {!overview.isEmpty && (
        <Stack gap="4">
          <GridViewBar
            namespace="bodyStats"
            filters={state.filters}
            views={state.views}
            columnIds={bodyStatsToolbarColumnIds}
            columnState={state.columnState}
            onColumnVisibleChange={state.onColumnVisibleChange}
          />
          <BodyStatsChart
            data={chartData}
            view={chartView}
            activeKey={activeKey}
            onActiveKeyChange={setActiveKey}
            metrics={chartMetrics.metrics}
            onMetricsChange={chartMetrics.setMetrics}
            kinds={preferences.chartKinds}
            onKindsChange={(chartKinds) => updatePreferences({ chartKinds })}
            chosenGrouping={grouping.chosen}
            onChosenGroupingChange={grouping.setChosen}
            open={preferences.chartOpen}
            onOpenChange={(chartOpen) => updatePreferences({ chartOpen })}
          />
          <BodyStatsGrid
            where={state.where}
            filterModel={state.filterModel}
            sortModel={state.sortModel}
            columnState={state.columnState}
            resetTableVersion={state.resetTableVersion}
            refreshVersion={gridRefreshVersion}
            createdRow={createdRow}
            isCreating={mutations.isSaving || !overview.isLoaded}
            onCreate={createMeasurement}
            onDataChanged={onDataChanged}
            onColumnStateChange={state.onColumnStateChange}
            onGridStateChange={state.onGridStateChange}
            grouping={chartView.grouping}
            activeKey={activeKey}
            onActiveKeyChange={setActiveKey}
          />
        </Stack>
      )}
    </Stack>
  )
}

export function BodyStatsPage() {
  const { t } = useTranslation()
  const [refreshKey, onDataChanged] = useFetchKey()

  return (
    <Page title={t('nav.bodyStats')} hideTitle>
      <BodyStatsContent refreshKey={refreshKey} onDataChanged={onDataChanged} />
    </Page>
  )
}
