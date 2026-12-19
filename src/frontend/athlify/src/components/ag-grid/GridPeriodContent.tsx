import { Button, Field, Flex, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { RelativeDateField } from '../RelativeDateField'
import type { GridPageFilterControls } from './useGridPageState'

interface DateBoundFieldProps {
  label: string
  value: string
  onCommit: (value: string) => void
}

function DateBoundField({ label, value, onCommit }: DateBoundFieldProps) {
  const { t } = useTranslation()

  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <RelativeDateField
        label={label}
        value={value}
        commitEmpty
        portalled={false}
        invalidDateText={t('pageControls.invalidDate')}
        onCommit={onCommit}
      />
    </Field.Root>
  )
}

/** The period chip of a grid page: from, to and the shortcuts. */
export function GridPeriodContent({ filters }: { filters: GridPageFilterControls }) {
  const { t } = useTranslation()

  return (
    <Stack gap="3">
      <DateBoundField
        label={t('pageControls.from')}
        value={filters.fromFilter}
        onCommit={filters.onFromFilterChange}
      />
      <DateBoundField
        label={t('pageControls.to')}
        value={filters.toFilter}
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
