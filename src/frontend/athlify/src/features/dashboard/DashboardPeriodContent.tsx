import { Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { DateBoundField } from '../../components/DateBoundField'
import { ChoiceChips } from '../../components/view-bar/ChoiceChips'
import { periods } from '../../lib/period'
import { ALL_SINCE, type DashboardState, type DashboardStateActions } from './useDashboardPageState'

/** The period chip of the Dashboard: the quick periods and a custom range. */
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
      <ChoiceChips
        label={t('dashboard.filters.period')}
        options={periods}
        value={state.period}
        optionLabel={(period) => t(`dashboard.filters.periods.${period}`)}
        onChange={state.setPeriod}
      />
      <DateBoundField
        label={t('dashboard.filters.from')}
        value={shownBound(state.rangeInput.from)}
        invalidDateText={invalidDateText}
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
