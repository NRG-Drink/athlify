import { Box, SimpleGrid, Stack } from '@chakra-ui/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Page } from '../../components/Page'
import { useFetchKey } from '../../relay/useFetchKey'
import { metricByKey } from '../body-stats/bodyStatsMetrics'
import { alignBuckets, sharedDomain, type CompareSide } from './dashboardCompare'
import { DashboardFilters } from './DashboardFilters'
import { trackMetricByKey } from './dashboardMetrics'
import { DashboardPanel, type DashboardPanelDomains } from './DashboardPanel'
import { useDashboardPreferences, useDashboardViews } from './dashboardPreferences'
import { useBucketLabels } from './useBucketLabels'
import { useDashboardPageState } from './useDashboardPageState'
import { useDashboardRange } from './useDashboardRange'
import { useDashboardTags } from './useDashboardTags'
import { useTableSync } from './useTableSync'

/**
 * Width of the compare panels on wide screens: twice the app's content width, but never wider than
 * the viewport minus the container's side padding. The filters keep the normal content width.
 */
const COMPARE_WIDTH = 'min(calc(2 * var(--chakra-sizes-7xl)), calc(100vw - 4rem))'

function DashboardContent({ refreshKey }: { refreshKey: number }) {
  const { t } = useTranslation()
  const labels = useBucketLabels()
  const state = useDashboardPageState()
  const { preferences, updatePreferences } = useDashboardPreferences()
  const savedViews = useDashboardViews()
  const tags = useDashboardTags()
  const trackMetric = trackMetricByKey(preferences.trackMetric)
  const bodyMetric = metricByKey(preferences.bodyMetric)
  const shared = {
    filters: state.filters,
    grouping: state.grouping,
    refreshKey,
    trackMetric,
    bodyMetric,
    labels,
  }
  const main = useDashboardRange({ ...shared, range: state.range })
  const comparison = useDashboardRange({ ...shared, range: state.compare?.range })
  const comparing = state.compare !== undefined
  const compareMode = state.compare?.mode
  const alignment = useMemo(
    () =>
      compareMode &&
      alignBuckets(main.view.buckets, comparison.view.buckets, compareMode, state.grouping),
    [compareMode, main.view.buckets, comparison.view.buckets, state.grouping],
  )
  const [hover, setHover] = useState<{ side: CompareSide; key: string; search: string }>()
  const hovered = hover?.search === state.search ? hover : undefined
  const activeKeyOf = (side: CompareSide) => {
    if (!hovered) return undefined
    if (hovered.side === side) return hovered.key
    return (side === 'main' ? alignment?.toMain : alignment?.toComparison)?.get(hovered.key)
  }
  const search = state.search
  const changeHover = useCallback(
    (side: CompareSide, key: string | undefined) =>
      setHover((current) => {
        if (key === undefined) return undefined
        if (current?.side === side && current.key === key && current.search === search) {
          return current
        }
        return { side, key, search }
      }),
    [search],
  )
  const changeMainKey = useCallback((key?: string) => changeHover('main', key), [changeHover])
  const changeComparisonKey = useCallback(
    (key?: string) => changeHover('comparison', key),
    [changeHover],
  )

  const domains = useMemo<DashboardPanelDomains>(
    () =>
      comparing
        ? {
            track: sharedDomain(main.trackSeries, comparison.trackSeries),
            fitness: sharedDomain(main.fitnessSeries, comparison.fitnessSeries),
            body: sharedDomain(main.bodySeries, comparison.bodySeries),
          }
        : {},
    [
      comparing,
      main.trackSeries,
      main.fitnessSeries,
      main.bodySeries,
      comparison.trackSeries,
      comparison.fitnessSeries,
      comparison.bodySeries,
    ],
  )
  const tableSync = useTableSync()
  const compareA = {
    title: t('dashboard.compare.rangeA'),
    domains,
    tableSync: { tableId: 'main', channel: tableSync },
  }
  const compareB = {
    title: t('dashboard.compare.rangeB'),
    domains,
    tableSync: { tableId: 'comparison', channel: tableSync },
  }

  const wideProps = {
    w: { lg: COMPARE_WIDTH },
    mx: { lg: `calc((100% - ${COMPARE_WIDTH}) / 2)` },
  }
  const mainPanel = (
    <DashboardPanel
      result={main}
      preferences={preferences}
      onPreferencesChange={updatePreferences}
      activeKey={activeKeyOf('main')}
      onActiveKeyChange={changeMainKey}
      compare={comparing ? compareA : undefined}
      layout={state.layout}
    />
  )
  const comparisonPanel = (
    <DashboardPanel
      result={comparison}
      preferences={preferences}
      onPreferencesChange={updatePreferences}
      activeKey={activeKeyOf('comparison')}
      onActiveKeyChange={changeComparisonKey}
      compare={compareB}
      layout={state.layout}
    />
  )

  return (
    <Stack gap="6">
      <DashboardFilters
        state={state}
        tags={tags.options}
        hasMoreTags={tags.hasMore}
        views={savedViews.views}
        viewsStorageFailed={savedViews.storageFailed}
        onSaveView={savedViews.save}
        onDeleteView={savedViews.remove}
        open={preferences.controlsOpen}
        onOpenChange={(controlsOpen) => updatePreferences({ controlsOpen })}
      />

      {comparing && state.layout === 'columns' && (
        <SimpleGrid columns={{ base: 1, lg: 2 }} gap="6" {...wideProps}>
          {comparisonPanel}
          {mainPanel}
        </SimpleGrid>
      )}
      {comparing && state.layout === 'rows' && (
        <Stack gap="6" {...wideProps}>
          {mainPanel}
          {comparisonPanel}
        </Stack>
      )}
      {!comparing && state.layout === 'rows' && <Box {...wideProps}>{mainPanel}</Box>}
      {!comparing && state.layout === 'columns' && mainPanel}
    </Stack>
  )
}

export function DashboardPage() {
  const { t } = useTranslation()
  const [refreshKey] = useFetchKey()

  return (
    <Page title={t('nav.dashboard')}>
      <DashboardContent refreshKey={refreshKey} />
    </Page>
  )
}
