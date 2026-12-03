import { Box, Button, Field, Flex, Input } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuRotateCcw, LuSearch } from 'react-icons/lu'
import { Checklist } from '../../components/Checklist'
import { FilterPopover } from '../../components/ColumnFilter'
import { activityTypes, type ActivityFilterKey, type ActivityFilters, type FilterOption } from './activityFilters'
import { enumOptions } from './activityFormatting'

interface Props {
  quickFilter: string
  filters: ActivityFilters
  vehicles: readonly FilterOption[]
  tags: readonly FilterOption[]
  /** Whether any filter is set; shows the reset button. */
  active: boolean
  onQuickFilterChange: (value: string) => void
  onFilterChange: (key: ActivityFilterKey, values: string[]) => void
  onReset: () => void
}

interface TriggerProps {
  label: string
  count: number
}

function FilterButton({ label, count, ...rest }: TriggerProps) {
  return (
    <Button size="sm" variant={count > 0 ? 'subtle' : 'outline'} {...rest}>
      {label}
      {count > 0 && (
        <Box as="span" fontWeight="semibold">
          {count}
        </Box>
      )}
      <LuChevronDown aria-hidden />
    </Button>
  )
}

/** The type, bicycle and tag filters and the search as popover buttons for a toolbar. */
export function ActivityCategoryFilters({
  quickFilter,
  filters,
  vehicles,
  tags,
  active,
  onQuickFilterChange,
  onFilterChange,
  onReset,
}: Props) {
  const { t } = useTranslation()
  const lists = [
    {
      key: 'type' as const,
      label: t('activities.filters.type'),
      options: enumOptions(t, 'types', activityTypes),
      value: filters.types ?? [],
      searchable: false,
    },
    {
      key: 'vehicle' as const,
      label: t('activities.filters.vehicle'),
      options: vehicles,
      value: filters.vehicleIds ?? [],
      searchable: true,
    },
    {
      key: 'tag' as const,
      label: t('activities.filters.tag'),
      options: tags,
      value: filters.tagIds ?? [],
      searchable: true,
    },
  ]
  return (
    <Flex gap="2" wrap="nowrap" flexShrink="0" align="center">
      {lists
        .filter((list) => list.options.length > 0)
        .map((list) => (
          <FilterPopover
            key={list.key}
            title={list.label}
            trigger={<FilterButton label={list.label} count={list.value.length} />}
            content={() => (
              <Checklist
                label={list.label}
                options={list.options}
                value={list.value}
                onChange={(values) => onFilterChange(list.key, values)}
                searchable={list.searchable}
              />
            )}
          />
        ))}
      <FilterPopover
        title={t('activities.controls.quickFilter')}
        trigger={
          <Button
            size="sm"
            variant={quickFilter ? 'subtle' : 'outline'}
            aria-label={t('activities.controls.quickFilter')}
          >
            <LuSearch aria-hidden />
            {quickFilter && (
              <Box as="span" maxW="8rem" truncate>
                {quickFilter}
              </Box>
            )}
          </Button>
        }
        content={() => (
          <Field.Root>
            <Field.Label>{t('activities.controls.quickFilter')}</Field.Label>
            <Input
              autoFocus
              value={quickFilter}
              onChange={(event) => onQuickFilterChange(event.target.value)}
            />
          </Field.Root>
        )}
      />
      {active && (
        <Button size="sm" variant="ghost" onClick={onReset}>
          <LuRotateCcw aria-hidden />
          {t('activities.controls.resetFilters')}
        </Button>
      )}
    </Flex>
  )
}
