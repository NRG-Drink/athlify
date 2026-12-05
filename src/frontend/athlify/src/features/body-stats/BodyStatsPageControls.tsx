import { Box, Button, Collapsible, Field, Grid, Input, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BorderedGroup } from '../../components/BorderedGroup'
import { RelativeDateField } from '../../components/RelativeDateField'
import { SavedViewPicker } from '../../components/saved-views/SavedViewPicker'
import { gridSavedViewTexts } from '../../components/saved-views/savedViewTexts'
import { SavedViewsFeedback } from '../../components/saved-views/SavedViewsFeedback'
import type {
  BodyStatsPageFilterControls,
  BodyStatsSavedViewControls,
} from './useBodyStatsPageState'
import { LuChevronRight } from 'react-icons/lu'

type BodyStatsPageControlsProps = {
  filters: BodyStatsPageFilterControls
  views: BodyStatsSavedViewControls
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function BodyStatsPageControls({
  filters,
  views,
  open,
  onOpenChange,
}: BodyStatsPageControlsProps) {
  const { t } = useTranslation()
  const viewTexts = gridSavedViewTexts(t, 'bodyStats')
  const [invalidFields, setInvalidFields] = useState({ from: false, to: false })

  return (
    <Collapsible.Root open={open} onOpenChange={(details) => onOpenChange(details.open)}>
      <Box
        display="grid"
        bg="bg.panel"
        gap="2"
        borderWidth="1px"
        borderColor="border"
        borderRadius="15px"
        p="3"
      >
        <Collapsible.Trigger display="flex" gap="2" alignItems="center">
          <Collapsible.Indicator transition="transform 0.2s" _open={{ transform: 'rotate(90deg)' }}>
            <LuChevronRight />
          </Collapsible.Indicator>
          <Text>{t('bodyStats.controls.title')}</Text>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Box display="grid" gap="3">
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
                gap="3"
              >
                <Field.Root gridColumn={{ base: '1 / -1', md: 'auto' }}>
                  <Field.Label>{t('bodyStats.controls.quickFilter')}</Field.Label>
                  <Input
                    aria-label={t('bodyStats.controls.quickFilter')}
                    value={filters.quickFilter}
                    onChange={(event) => filters.onQuickFilterChange(event.target.value)}
                  />
                </Field.Root>
                <Field.Root invalid={invalidFields.from}>
                  <Field.Label>{t('bodyStats.controls.fromFilter')}</Field.Label>
                  <RelativeDateField
                    label={t('bodyStats.controls.fromFilter')}
                    value={filters.fromFilter}
                    commitEmpty
                    invalidDateText={t('bodyStats.controls.invalidDate')}
                    onInvalidChange={(from) => setInvalidFields((current) => ({ ...current, from }))}
                    onCommit={filters.onFromFilterChange}
                  />
                </Field.Root>
                <Field.Root invalid={invalidFields.to}>
                  <Field.Label>{t('bodyStats.controls.toFilter')}</Field.Label>
                  <RelativeDateField
                    label={t('bodyStats.controls.toFilter')}
                    value={filters.toFilter}
                    commitEmpty
                    invalidDateText={t('bodyStats.controls.invalidDate')}
                    onInvalidChange={(to) => setInvalidFields((current) => ({ ...current, to }))}
                    onCommit={filters.onToFilterChange}
                  />
                </Field.Root>
                <Field.Root gridColumn={{ base: '1 / -1', md: 'auto' }}>
                  <Field.Label>{t('bodyStats.controls.filterActions')}</Field.Label>
                  <Grid templateColumns="repeat(2, max-content)" gap="2">
                    <Button size="sm" onClick={filters.onFilterYearToDate}>
                      {t('bodyStats.controls.filterYtd')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={filters.onResetFilters}>
                      {t('bodyStats.controls.resetFilters')}
                    </Button>
                  </Grid>
                </Field.Root>
              </Grid>
            </BorderedGroup>
          </Box>
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}
