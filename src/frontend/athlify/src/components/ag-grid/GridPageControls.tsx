import { Button, Field, Flex, Grid, Input } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BorderedGroup } from '../BorderedGroup'
import { ControlsPanel, type ControlsPanelProps } from '../ControlsPanel'
import { RelativeDateField } from '../RelativeDateField'
import { SavedViewPicker } from '../saved-views/SavedViewPicker'
import { gridSavedViewTexts } from '../saved-views/savedViewTexts'
import { SavedViewsFeedback } from '../saved-views/SavedViewsFeedback'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import type { GridPageFilterControls } from './useGridPageState'

interface DateBoundFieldProps {
  label: string
  value: string
  invalid: boolean
  onInvalidChange: (invalid: boolean) => void
  onCommit: (value: string) => void
}

function DateBoundField({ label, value, invalid, onInvalidChange, onCommit }: DateBoundFieldProps) {
  const { t } = useTranslation()

  return (
    <Field.Root invalid={invalid}>
      <Field.Label>{label}</Field.Label>
      <RelativeDateField
        label={label}
        value={value}
        commitEmpty
        invalidDateText={t('pageControls.invalidDate')}
        onInvalidChange={onInvalidChange}
        onCommit={onCommit}
      />
    </Field.Root>
  )
}

type NamedView = { id: string; name: string }

interface GridPageControlsProps<TView extends NamedView> extends Pick<
  ControlsPanelProps,
  'open' | 'onOpenChange'
> {
  /** Page whose saved-view texts the panel shows. */
  namespace: 'activities' | 'events' | 'bodyStats'
  filters: GridPageFilterControls
  views: SavedViewControls<TView>
  /** How many columns are filtered; counted in the hint of the folded panel. */
  columnFilterCount: number
}

export function GridPageControls<TView extends NamedView>({
  namespace,
  filters,
  views,
  columnFilterCount,
  ...panelProps
}: GridPageControlsProps<TView>) {
  const { t } = useTranslation()
  const viewTexts = gridSavedViewTexts(t, namespace)
  const [invalidFields, setInvalidFields] = useState({ from: false, to: false })
  const setInvalid = (bound: 'from' | 'to') => (invalid: boolean) =>
    setInvalidFields((current) => ({ ...current, [bound]: invalid }))

  const activeFilterCount =
    columnFilterCount +
    (filters.quickFilter.trim() ? 1 : 0) +
    (filters.fromFilter || filters.toFilter ? 1 : 0)
  const summary =
    activeFilterCount > 0
      ? t('pageControls.activeFilters', { count: activeFilterCount })
      : undefined

  return (
    <ControlsPanel title={t('pageControls.title')} summary={summary} {...panelProps}>
      <SavedViewPicker
        views={views}
        texts={viewTexts}
        saveBlocked={invalidFields.from || invalidFields.to}
      />

      <SavedViewsFeedback views={views} texts={viewTexts} />

      <BorderedGroup label={t('savedViews.filterGroup')}>
        <Grid
          templateColumns={{
            base: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))',
            lg: 'minmax(12rem, 2fr) minmax(10rem, 1fr) minmax(10rem, 1fr) max-content',
          }}
          alignItems="center"
          gap="4"
        >
          <Field.Root gridColumn={{ md: '1 / -1', lg: 'auto' }}>
            <Field.Label>{t('pageControls.quickFilter')}</Field.Label>
            <Input
              aria-label={t('pageControls.quickFilter')}
              value={filters.quickFilter}
              onChange={(event) => filters.onQuickFilterChange(event.target.value)}
            />
          </Field.Root>
          <DateBoundField
            label={t('pageControls.from')}
            value={filters.fromFilter}
            invalid={invalidFields.from}
            onInvalidChange={setInvalid('from')}
            onCommit={filters.onFromFilterChange}
          />
          <DateBoundField
            label={t('pageControls.to')}
            value={filters.toFilter}
            invalid={invalidFields.to}
            onInvalidChange={setInvalid('to')}
            onCommit={filters.onToFilterChange}
          />
          <Field.Root gridColumn={{ md: '1 / -1', lg: 'auto' }}>
            <Field.Label>{t('pageControls.filterActions')}</Field.Label>
            <Flex wrap="wrap" gap="2">
              <Button size="sm" onClick={filters.onFilterYearToDate}>
                {t('pageControls.filterYtd')}
              </Button>
              <Button size="sm" variant="outline" onClick={filters.onResetFilters}>
                {t('pageControls.resetFilters')}
              </Button>
            </Flex>
          </Field.Root>
        </Grid>
      </BorderedGroup>
    </ControlsPanel>
  )
}
