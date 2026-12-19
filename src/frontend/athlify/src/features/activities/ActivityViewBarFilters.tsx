import { Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { ToggleChips } from '../../components/view-bar/ToggleChips'
import type { ActivityFilterKey, ActivityFilters, FilterOption } from './activityFilters'
import { ratingOptions, ratingScales } from './ratingScales'

interface ActivityViewBarFiltersProps {
  filters: ActivityFilters
  types: readonly FilterOption[]
  bikes: readonly FilterOption[]
  tags: readonly FilterOption[]
  hasMoreBikes: boolean
  hasMoreTags: boolean
  onChange: (key: ActivityFilterKey, values: string[]) => void
}

/** The type, bicycle, tag and wind filters inside the filter chip of the Activities table. */
export function ActivityViewBarFilters({
  filters,
  types,
  bikes,
  tags,
  hasMoreBikes,
  hasMoreTags,
  onChange,
}: ActivityViewBarFiltersProps) {
  const { t } = useTranslation()

  return (
    <Stack gap="3">
      <ToggleChips
        label={t('activities.filters.type')}
        options={types}
        selectedIds={filters.typeIds ?? []}
        onChange={(values) => onChange('type', values)}
      />
      <ToggleChips
        label={t('activities.filters.bike')}
        options={bikes}
        hasMore={hasMoreBikes}
        selectedIds={filters.bikeIds ?? []}
        onChange={(values) => onChange('bike', values)}
      />
      <ToggleChips
        label={t('activities.filters.tag')}
        options={tags}
        hasMore={hasMoreTags}
        selectedIds={filters.tagIds ?? []}
        onChange={(values) => onChange('tag', values)}
      />
      <ToggleChips
        label={t('activities.filters.wind')}
        options={ratingOptions(t, ratingScales.wind)}
        selectedIds={(filters.winds ?? []).map(String)}
        onChange={(values) => onChange('wind', values)}
      />
    </Stack>
  )
}
