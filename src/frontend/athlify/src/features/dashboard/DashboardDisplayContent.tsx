import { Button, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { ChipGroup } from '../../components/view-bar/ChipGroup'
import { ColumnChoices } from '../../components/view-bar/ColumnChoices'
import { groupings } from '../../lib/aggregate'
import { dashboardColumnIds, defaultDashboardColumns } from './dashboardTableColumns'
import { dashboardLayouts } from './dashboardUrlFormat'
import type { DashboardDisplay } from './useDashboardDisplay'
import type { DashboardState, DashboardStateActions } from './useDashboardPageState'

interface DashboardDisplayContentProps {
  state: DashboardState & DashboardStateActions
  display: DashboardDisplay
}

/** The display chip of the Dashboard: grouping, layout and the table columns. */
export function DashboardDisplayContent({ state, display }: DashboardDisplayContentProps) {
  const { t } = useTranslation()

  const setColumnVisible = (columnId: string, visible: boolean) =>
    display.applyColumns(
      display.columns.map((column) =>
        column.colId === columnId ? { ...column, hide: !visible } : column,
      ),
    )

  const resetColumns = () => {
    display.applyColumns([...defaultDashboardColumns])
    state.setSort([])
  }

  return (
    <Stack gap="3">
      <ChipGroup label={t('dashboard.filters.grouping')}>
        {groupings.map((grouping) => (
          <Button
            key={grouping}
            size="xs"
            variant={state.grouping === grouping ? 'solid' : 'outline'}
            aria-pressed={state.grouping === grouping}
            onClick={() => state.setGrouping(grouping)}
          >
            {t(`dashboard.grouping.${grouping}`)}
          </Button>
        ))}
      </ChipGroup>
      <ChipGroup label={t('dashboard.filters.layout')}>
        {dashboardLayouts.map((layout) => (
          <Button
            key={layout}
            size="xs"
            variant={state.layout === layout ? 'solid' : 'outline'}
            aria-pressed={state.layout === layout}
            onClick={() => state.setLayout(layout)}
          >
            {t(`dashboard.filters.layouts.${layout}`)}
          </Button>
        ))}
      </ChipGroup>
      <ColumnChoices
        columns={dashboardColumnIds
          .filter((id) => id !== 'period')
          .map((id) => ({ id, label: t(`dashboard.table.${id}`) }))}
        visibleColumns={display.columns.filter(({ hide }) => !hide).map(({ colId }) => colId)}
        onVisibleChange={setColumnVisible}
      />
      <Button size="sm" variant="outline" alignSelf="start" onClick={resetColumns}>
        {t('dashboard.table.columnPicker.reset')}
      </Button>
    </Stack>
  )
}
