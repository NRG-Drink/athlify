import { Button, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  visibleColumnIds,
  withColumnVisible,
} from '../../components/ag-grid/useGridColumnPreferences'
import { ColumnChoices } from '../../components/view-bar/ColumnChoices'
import { dashboardColumnIds, defaultDashboardColumns } from './dashboardTableColumns'
import type { DashboardDisplay } from './useDashboardDisplay'

interface DashboardColumnChoicesProps {
  onResetSort: () => void
  display: DashboardDisplay
}

export function DashboardColumnChoices({ onResetSort, display }: DashboardColumnChoicesProps) {
  const { t } = useTranslation()

  const setColumnVisible = (columnId: string, visible: boolean) =>
    display.applyColumns(withColumnVisible(display.columns, columnId, visible))

  const resetColumns = () => {
    display.applyColumns([...defaultDashboardColumns])
    onResetSort()
  }

  return (
    <Stack gap="3">
      <ColumnChoices
        columns={dashboardColumnIds
          .filter((id) => id !== 'period')
          .map((id) => ({ id, label: t(`dashboard.table.${id}`) }))}
        visibleColumns={visibleColumnIds(display.columns)}
        onVisibleChange={setColumnVisible}
      />
      <Button size="sm" variant="outline" alignSelf="start" onClick={resetColumns}>
        {t('dashboard.table.columnPicker.reset')}
      </Button>
    </Stack>
  )
}
