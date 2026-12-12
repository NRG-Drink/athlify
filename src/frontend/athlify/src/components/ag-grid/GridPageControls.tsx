import { Box, Button, Field, Grid, Input } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BorderedGroup } from '../BorderedGroup'
import { ControlsPanel } from '../ControlsPanel'
import { RelativeDateField } from '../RelativeDateField'
import { SavedViewPicker } from '../saved-views/SavedViewPicker'
import { gridSavedViewTexts } from '../saved-views/savedViewTexts'
import { SavedViewsFeedback } from '../saved-views/SavedViewsFeedback'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import type { GridPageFilterControls } from './useGridPageState'

interface GridPageControlsProps<TView extends { id: string; name: string }> {
  /** Page whose saved-view texts the panel shows. */
  namespace: 'activities' | 'events' | 'bodyStats'
  filters: GridPageFilterControls
  views: SavedViewControls<TView>
  summary?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export function GridPageControls<TView extends { id: string; name: string }>({
  namespace,
  filters,
  views,
  summary,
  open,
  defaultOpen,
  onOpenChange,
}: GridPageControlsProps<TView>) {
  const { t } = useTranslation()
  const viewTexts = gridSavedViewTexts(t, namespace)
  const [invalidFields, setInvalidFields] = useState({ from: false, to: false })

  return (
    <ControlsPanel
      title={t('pageControls.title')}
      summary={summary}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
    >
      <SavedViewPicker
        views={views}
        texts={viewTexts}
        saveBlocked={invalidFields.from || invalidFields.to}
      />

      <SavedViewsFeedback views={views} texts={viewTexts} />

      <BorderedGroup label={t('savedViews.filterGroup')}>
        <Grid
          templateColumns={{
            base: 'repeat(2, minmax(0, 1fr))',
            md: 'minmax(12rem, 2fr) minmax(10rem, 1fr) minmax(10rem, 1fr) max-content',
          }}
          alignItems="center"
          gap="4"
        >
          <Field.Root gridColumn={{ base: '1 / -1', md: 'auto' }}>
            <Field.Label>{t('pageControls.quickFilter')}</Field.Label>
            <Input
              aria-label={t('pageControls.quickFilter')}
              value={filters.quickFilter}
              onChange={(event) => filters.onQuickFilterChange(event.target.value)}
            />
          </Field.Root>
          <Field.Root invalid={invalidFields.from}>
            <Field.Label>{t('pageControls.from')}</Field.Label>
            <RelativeDateField
              label={t('pageControls.from')}
              value={filters.fromFilter}
              commitEmpty
              invalidDateText={t('pageControls.invalidDate')}
              onInvalidChange={(from) => setInvalidFields((current) => ({ ...current, from }))}
              onCommit={filters.onFromFilterChange}
            />
          </Field.Root>
          <Field.Root invalid={invalidFields.to}>
            <Field.Label>{t('pageControls.to')}</Field.Label>
            <RelativeDateField
              label={t('pageControls.to')}
              value={filters.toFilter}
              commitEmpty
              invalidDateText={t('pageControls.invalidDate')}
              onInvalidChange={(to) => setInvalidFields((current) => ({ ...current, to }))}
              onCommit={filters.onToFilterChange}
            />
          </Field.Root>
          <Field.Root gridColumn={{ base: '1 / -1', md: 'auto' }}>
            <Field.Label>{t('pageControls.filterActions')}</Field.Label>
            <Box display="grid" gridTemplateColumns="repeat(2, max-content)" gap="2">
              <Button size="sm" onClick={filters.onFilterYearToDate}>
                {t('pageControls.filterYtd')}
              </Button>
              <Button size="sm" variant="outline" onClick={filters.onResetFilters}>
                {t('pageControls.resetFilters')}
              </Button>
            </Box>
          </Field.Root>
        </Grid>
      </BorderedGroup>
    </ControlsPanel>
  )
}
