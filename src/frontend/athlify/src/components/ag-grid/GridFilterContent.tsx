import { Button, Field, Input } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuX } from 'react-icons/lu'
import type { ChecklistOption } from '../Checklist'
import { ChipGroup } from '../view-bar/ChipGroup'
import { FilterChipContent } from '../view-bar/FilterChipContent'
import type { GridPageFilterControls } from './useGridPageState'

interface GridFilterContentProps {
  filters: GridPageFilterControls
  /** The columns filtered in the column headers, each with its name. */
  headerFilters: readonly ChecklistOption[]
  /** Filters of the page itself, shown between the search and the column filters. */
  children?: ReactNode
}

/** The filter chip of a grid page: search, the page's filters and the column filters. */
export function GridFilterContent({ filters, headerFilters, children }: GridFilterContentProps) {
  const { t } = useTranslation()

  return (
    <FilterChipContent resetLabel={t('pageControls.resetFilters')} onReset={filters.onResetFilters}>
      <Field.Root>
        <Field.Label>{t('pageControls.quickFilter')}</Field.Label>
        <Input
          value={filters.quickFilter}
          onChange={(event) => filters.onQuickFilterChange(event.target.value)}
        />
      </Field.Root>
      {children}
      {headerFilters.length > 0 && (
        <ChipGroup label={t('viewBar.headerFilters')}>
          {headerFilters.map(({ id, label }) => (
            <Button
              key={id}
              size="xs"
              variant="subtle"
              aria-label={t('viewBar.removeFilter', { column: label })}
              onClick={() => filters.onRemoveColumnFilter(id)}
            >
              {label}
              <LuX aria-hidden />
            </Button>
          ))}
        </ChipGroup>
      )}
    </FilterChipContent>
  )
}
