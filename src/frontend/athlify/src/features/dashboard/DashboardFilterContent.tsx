import { Box, Button, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuRotateCcw } from 'react-icons/lu'
import { ChipGroup } from '../../components/view-bar/ChipGroup'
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
  const compareMode = state.compare?.mode

  return (
    <Stack gap="3">
      <Box maxH="min(28rem, 55dvh)" overflowY="auto" mx="-1" px="1">
        <Stack gap="3">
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
          <ChipGroup label={t('dashboard.filters.compare')}>
            {compareOptions.map((option) => {
              const selected = (compareMode ?? 'off') === option
              return (
                <Button
                  key={option}
                  size="xs"
                  variant={selected ? 'solid' : 'outline'}
                  aria-pressed={selected}
                  disabled={unbounded && option !== 'off'}
                  onClick={() => state.setCompareMode(option === 'off' ? undefined : option)}
                >
                  {t(`dashboard.filters.compareModes.${option}`)}
                </Button>
              )
            })}
          </ChipGroup>
          {unbounded && (
            <Text fontSize="xs" color="fg.muted">
              {t('dashboard.filters.compareAllHint')}
            </Text>
          )}
        </Stack>
      </Box>
      <Button size="sm" variant="outline" alignSelf="start" onClick={state.resetFilters}>
        <LuRotateCcw aria-hidden />
        {t('dashboard.filters.reset')}
      </Button>
    </Stack>
  )
}
