import { Field, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { RelativeDateField } from '../../components/RelativeDateField'
import { ChoiceChips } from '../../components/view-bar/ChoiceChips'
import { periods } from '../../lib/period'
import { ALL_SINCE, type DashboardState, type DashboardStateActions } from './useDashboardPageState'

interface RangeFieldProps {
  label: string
  committed: string
  onCommit: (key: string) => void
}

function RangeField({ label, committed, onCommit }: RangeFieldProps) {
  const { t } = useTranslation()

  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <RelativeDateField
        label={label}
        value={committed === ALL_SINCE ? '' : committed}
        portalled={false}
        invalidDateText={t('dashboard.filters.invalidDate')}
        onCommit={onCommit}
      />
    </Field.Root>
  )
}

/** The period chip of the Dashboard: the quick periods and a custom range. */
export function DashboardPeriodContent({
  state,
}: {
  state: DashboardState & DashboardStateActions
}) {
  const { t } = useTranslation()

  return (
    <Stack gap="3">
      <ChoiceChips
        label={t('dashboard.filters.period')}
        options={periods}
        value={state.period}
        optionLabel={(period) => t(`dashboard.filters.periods.${period}`)}
        onChange={state.setPeriod}
      />
      <RangeField
        label={t('dashboard.filters.from')}
        committed={state.rangeInput.from}
        onCommit={state.setFrom}
      />
      <RangeField
        label={t('dashboard.filters.to')}
        committed={state.rangeInput.to}
        onCommit={state.setTo}
      />
    </Stack>
  )
}
