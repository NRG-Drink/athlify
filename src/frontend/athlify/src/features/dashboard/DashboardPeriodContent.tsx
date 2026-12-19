import { Button, Field, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { RelativeDateField } from '../../components/RelativeDateField'
import { ChipGroup } from '../../components/view-bar/ChipGroup'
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
      <ChipGroup label={t('dashboard.filters.period')}>
        {periods.map((period) => (
          <Button
            key={period}
            size="xs"
            variant={state.period === period ? 'solid' : 'outline'}
            aria-pressed={state.period === period}
            onClick={() => state.setPeriod(period)}
          >
            {t(`dashboard.filters.periods.${period}`)}
          </Button>
        ))}
      </ChipGroup>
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
