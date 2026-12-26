import { Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { ChoiceList } from '../../components/view-bar/ChoiceList'
import { compareModes, type CompareMode } from '../../lib/compareRange'
import { ALL_SINCE, type DashboardState, type DashboardStateActions } from './useDashboardPageState'

const compareOptions: readonly (CompareMode | 'off')[] = ['off', ...compareModes]

export function DashboardCompareChoice({
  state,
}: {
  state: DashboardState & DashboardStateActions
}) {
  const { t } = useTranslation()
  const unbounded = state.range.from === ALL_SINCE

  return (
    <Stack gap="1">
      <ChoiceList
        label={t('dashboard.filters.compare')}
        options={compareOptions}
        value={state.compare?.mode ?? 'off'}
        optionLabel={(option) => t(`dashboard.filters.compareModes.${option}`)}
        onChange={(option) => state.setCompareMode(option === 'off' ? undefined : option)}
        isDisabled={(option) => unbounded && option !== 'off'}
      />
      {unbounded && (
        <Text fontSize="xs" color="fg.muted">
          {t('dashboard.filters.compareAllHint')}
        </Text>
      )}
    </Stack>
  )
}
