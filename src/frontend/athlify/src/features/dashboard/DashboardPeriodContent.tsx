import { Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { DateBoundField } from '../../components/DateBoundField'
import { ALL_SINCE, type DashboardState, type DashboardStateActions } from './useDashboardPageState'

export function DashboardPeriodContent({
  state,
}: {
  state: DashboardState & DashboardStateActions
}) {
  const { t } = useTranslation()
  const invalidDateText = t('dashboard.filters.invalidDate')
  const shownBound = (bound: string) => (bound === ALL_SINCE ? '' : bound)

  return (
    <Stack gap="3">
      <DateBoundField
        label={t('dashboard.filters.from')}
        value={shownBound(state.rangeInput.from)}
        invalidDateText={invalidDateText}
        commitEmpty
        onCommit={state.setFrom}
      />
      <DateBoundField
        label={t('dashboard.filters.to')}
        value={shownBound(state.rangeInput.to)}
        invalidDateText={invalidDateText}
        onCommit={state.setTo}
      />
    </Stack>
  )
}
