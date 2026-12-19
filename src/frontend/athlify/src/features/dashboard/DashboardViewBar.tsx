import { useTranslation } from 'react-i18next'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ViewBar } from '../../components/view-bar/ViewBar'
import { useFormat } from '../../i18n/useFormat'
import { dateFromKey } from '../../lib/period'
import { DashboardDisplayContent } from './DashboardDisplayContent'
import { DashboardFilterContent } from './DashboardFilterContent'
import { DashboardPeriodContent } from './DashboardPeriodContent'
import { readDashboardUrl } from './dashboardUrlFormat'
import type { DashboardView } from './dashboardViewCodec'
import { dashboardViewTexts } from './dashboardViewTexts'
import type { DashboardDisplay } from './useDashboardDisplay'
import type { DashboardFilterList } from './useDashboardFilterOptions'
import { ALL_SINCE, type DashboardState, type DashboardStateActions } from './useDashboardPageState'

interface DashboardViewBarProps {
  state: DashboardState & DashboardStateActions
  types: DashboardFilterList
  tags: DashboardFilterList
  views: SavedViewControls<DashboardView>
  display: DashboardDisplay
}

const defaultPeriod = readDashboardUrl(new URLSearchParams(), new Date()).filters.period

/** The view bar of the Dashboard: preset, period, filters and display settings. */
export function DashboardViewBar({ state, types, tags, views, display }: DashboardViewBarProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const periodValue = state.period
    ? t(`dashboard.filters.periods.${state.period}`)
    : t('dashboard.compare.rangeDates', {
        fromDate: state.range.from === ALL_SINCE ? '…' : format.date(dateFromKey(state.range.from)),
        toDate: format.date(dateFromKey(state.range.to)),
      })
  const activeCount = [
    state.filters.typeIds?.length,
    state.filters.tagIds?.length,
    state.compare,
  ].filter(Boolean).length

  return (
    <ViewBar
      views={views}
      texts={dashboardViewTexts(t)}
      period={{
        value: periodValue,
        isSet: state.period !== defaultPeriod,
        content: () => <DashboardPeriodContent state={state} />,
      }}
      filter={{
        value: activeCount ? t('viewBar.activeCount', { count: activeCount }) : t('viewBar.none'),
        isSet: activeCount > 0,
        content: () => <DashboardFilterContent state={state} types={types} tags={tags} />,
      }}
      display={{
        value: t('viewBar.groupedBy', { grouping: t(`dashboard.grouping.${state.grouping}`) }),
        isSet: false,
        content: () => <DashboardDisplayContent state={state} display={display} />,
      }}
    />
  )
}
