import { useTranslation } from 'react-i18next'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChoiceList } from '../../components/view-bar/ChoiceList'
import { RangeFilterField } from '../../components/view-bar/RangeFilterField'
import { ToggleChips } from '../../components/view-bar/ToggleChips'
import { ViewBar } from '../../components/view-bar/ViewBar'
import { groupings } from '../../lib/aggregate'
import { defaultDateRange } from '../../lib/period'
import { DashboardCompareChoice } from './DashboardCompareChoice'
import { DashboardPeriodContent } from './DashboardPeriodContent'
import { dashboardLayouts } from './dashboardUrlFormat'
import type { DashboardView } from './dashboardViewCodec'
import type { DashboardFilterList } from './useDashboardFilterOptions'
import { ALL_SINCE, type DashboardState, type DashboardStateActions } from './useDashboardPageState'

interface DashboardViewBarProps {
  state: DashboardState & DashboardStateActions
  types: DashboardFilterList
  tags: DashboardFilterList
  views: SavedViewControls<DashboardView>
}

export function DashboardViewBar({ state, types, tags, views }: DashboardViewBarProps) {
  const { t } = useTranslation()
  const defaultRange = defaultDateRange(new Date())
  const isOwnRange =
    state.period !== undefined ||
    state.range.from !== defaultRange.from ||
    state.range.to !== defaultRange.to
  const typeIds = state.filters.typeIds ?? []
  const tagIds = state.filters.tagIds ?? []
  const setCount = [isOwnRange, typeIds.length > 0, tagIds.length > 0].filter(Boolean).length
  const shownBound = (bound: string) => (bound === ALL_SINCE ? '' : bound)
  const invalidDateText = t('dashboard.filters.invalidDate')

  const typeChips = (
    <ToggleChips
      label={t('dashboard.filters.type')}
      options={types.options}
      hasMore={types.hasMore}
      selectedIds={typeIds}
      onChange={state.setTypeIds}
    />
  )
  const tagChips = (
    <ToggleChips
      label={t('dashboard.filters.tags')}
      options={tags.options}
      hasMore={tags.hasMore}
      selectedIds={tagIds}
      onChange={state.setTagIds}
    />
  )

  const compare = <DashboardCompareChoice state={state} />
  const grouping = (
    <ChoiceList
      label={t('dashboard.filters.grouping')}
      options={groupings}
      value={state.grouping}
      optionLabel={(option) => t(`dashboard.grouping.${option}`)}
      onChange={state.setGrouping}
    />
  )
  const layout = (
    <ChoiceList
      label={t('dashboard.filters.layout')}
      options={dashboardLayouts}
      value={state.layout}
      optionLabel={(option) => t(`dashboard.filters.layouts.${option}`)}
      onChange={state.setLayout}
    />
  )

  return (
    <ViewBar
      views={views}
      filters={{
        row: (
          <>
            <RangeFilterField
              label={t('dashboard.filters.from')}
              value={shownBound(state.rangeInput.from)}
              invalidDateText={invalidDateText}
              commitEmpty
              onCommit={state.setFrom}
            />
            <RangeFilterField
              label={t('dashboard.filters.to')}
              value={shownBound(state.rangeInput.to)}
              invalidDateText={invalidDateText}
              onCommit={state.setTo}
            />
          </>
        ),
        sheet: (
          <>
            <DashboardPeriodContent state={state} />
            {typeChips}
            {tagChips}
          </>
        ),
        sheetCount: setCount,
        canReset: setCount > 0,
        onReset: state.resetFilters,
        menu: {
          content: (
            <>
              {typeChips}
              {tagChips}
            </>
          ),
          count: [typeIds, tagIds].filter((ids) => ids.length > 0).length,
        },
      }}
      display={{
        sheet: (
          <>
            {compare}
            {grouping}
            {layout}
          </>
        ),
      }}
    />
  )
}
