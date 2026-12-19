import { Button, Flex, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { DateBoundField } from '../DateBoundField'
import type { GridPageFilterControls } from './useGridPageState'

/** The period chip of a grid page: from, to and the shortcuts. */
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
      <Flex wrap="wrap" gap="2">
        <Button size="sm" variant="outline" onClick={filters.onFilterYearToDate}>
          {t('pageControls.filterYtd')}
        </Button>
        <Button size="sm" variant="ghost" onClick={filters.onClearPeriod}>
          {t('viewBar.all')}
        </Button>
      </Flex>
    </Stack>
  )
}
