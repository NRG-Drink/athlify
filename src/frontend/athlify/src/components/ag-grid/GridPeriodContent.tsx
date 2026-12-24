import { Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { DateBoundField } from '../DateBoundField'
import type { GridPageFilterControls } from './useGridPageState'

export function GridPeriodContent({ filters }: { filters: GridPageFilterControls }) {
  const { t } = useTranslation()
  const invalidDateText = t('pageControls.invalidDate')

  return (
    <Stack gap="3">
      <DateBoundField
        label={t('pageControls.from')}
        value={filters.fromFilter}
        invalidDateText={invalidDateText}
        commitEmpty
        onCommit={filters.onFromFilterChange}
      />
      <DateBoundField
        label={t('pageControls.to')}
        value={filters.toFilter}
        invalidDateText={invalidDateText}
        commitEmpty
        onCommit={filters.onToFilterChange}
      />
    </Stack>
  )
}
