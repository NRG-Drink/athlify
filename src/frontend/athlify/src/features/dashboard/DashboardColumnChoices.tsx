import { Button, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  withColumnPinned,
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
        columnState={display.columns}
        onVisibleChange={setColumnVisible}
        onPinChange={(columnId, pin) =>
          display.applyColumns(withColumnPinned(display.columns, columnId, pin))
        }
      />
      <Button size="sm" variant="outline" alignSelf="start" onClick={resetColumns}>
        {t('dashboard.table.columnPicker.reset')}
      </Button>
    </Stack>
  )
}
