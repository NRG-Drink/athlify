import { Button, Field, Flex, Input, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuX } from 'react-icons/lu'
import type { ChecklistOption } from '../Checklist'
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
        <Flex role="group" aria-label={t('viewBar.headerFilters')} wrap="wrap" gap="1.5">
          <Text textStyle="kicker" color="fg.muted" w="full">
            {t('viewBar.headerFilters')}
          </Text>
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
        </Flex>
      )}
    </FilterChipContent>
  )
}
