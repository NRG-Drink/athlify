import { Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { ChoiceChips } from '../../components/view-bar/ChoiceChips'
import { FilterChipContent } from '../../components/view-bar/FilterChipContent'
import { ToggleChips } from '../../components/view-bar/ToggleChips'
import { compareModes, type CompareMode } from '../../lib/compareRange'
import type { DashboardFilterList } from './useDashboardFilterOptions'
import { ALL_SINCE, type DashboardState, type DashboardStateActions } from './useDashboardPageState'

interface DashboardFilterContentProps {
  state: DashboardState & DashboardStateActions
  types: DashboardFilterList
  tags: DashboardFilterList
}

const compareOptions: readonly (CompareMode | 'off')[] = ['off', ...compareModes]

/** The filter chip of the Dashboard: activity types, tags and the comparison range. */
export function DashboardFilterContent({ state, types, tags }: DashboardFilterContentProps) {
  const { t } = useTranslation()
  const unbounded = state.range.from === ALL_SINCE

  return (
    <FilterChipContent resetLabel={t('dashboard.filters.reset')} onReset={state.resetFilters}>
      <ToggleChips
        label={t('dashboard.filters.type')}
        options={types.options}
        hasMore={types.hasMore}
        selectedIds={state.filters.typeIds ?? []}
        onChange={state.setTypeIds}
      />
      <ToggleChips
        label={t('dashboard.filters.tags')}
        options={tags.options}
        hasMore={tags.hasMore}
        selectedIds={state.filters.tagIds ?? []}
        onChange={state.setTagIds}
      />
      <ChoiceChips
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
    </FilterChipContent>
  )
}
