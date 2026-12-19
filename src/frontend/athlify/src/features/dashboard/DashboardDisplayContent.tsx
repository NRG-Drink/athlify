import { Button, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { ChoiceChips } from '../../components/view-bar/ChoiceChips'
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
      <ChoiceChips
        label={t('dashboard.filters.grouping')}
        options={groupings}
        value={state.grouping}
        optionLabel={(grouping) => t(`dashboard.grouping.${grouping}`)}
        onChange={state.setGrouping}
      />
      <ChoiceChips
        label={t('dashboard.filters.layout')}
        options={dashboardLayouts}
        value={state.layout}
        optionLabel={(layout) => t(`dashboard.filters.layouts.${layout}`)}
        onChange={state.setLayout}
      />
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
