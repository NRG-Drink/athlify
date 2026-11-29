import {
  Box,
  Button,
  Collapsible,
  Field,
  Grid,
  Input,
  Text,
} from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DateField } from '../../components/DateField'
import { SavedViewPicker } from '../../components/saved-views/SavedViewPicker'
import { gridSavedViewTexts } from '../../components/saved-views/savedViewTexts'
import { SavedViewsFeedback } from '../../components/saved-views/SavedViewsFeedback'
import { localDateKey } from '../../lib/period'
import { parseDate } from '../../lib/dates'
import type { BodyStatsPageFilterControls, BodyStatsSavedViewControls } from './useBodyStatsPageState'
import { LuChevronRight } from 'react-icons/lu'

type BodyStatsPageControlsProps = {
  filters: BodyStatsPageFilterControls
  views: BodyStatsSavedViewControls
  open: boolean
  onOpenChange: (open: boolean) => void
}

type DateFilterDraft = {
  from: string
  to: string
  basedOn: string
}

function toDateFieldValue(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return match ? `${match[3]}.${match[2]}.${match[1]}` : ''
}

function toDateFilterValue(value: string): string | null {
  const date = parseDate(value)
  return date ? localDateKey(date) : null
}

function isCompleteDate(value: string): boolean {
  return /^\d{1,2}\.\d{1,2}\.(?:\d{2}|\d{4})$/.test(value.trim())
}

function hasFourDigitYear(value: string): boolean {
  return /^\d{1,2}\.\d{1,2}\.\d{4}$/.test(value.trim())
}

export function BodyStatsPageControls({
  filters,
  views,
  open,
  onOpenChange,
}: BodyStatsPageControlsProps) {
  const { t } = useTranslation()
  const viewTexts = gridSavedViewTexts(t, 'bodyStats')
  const dateFilterKey = JSON.stringify([filters.fromFilter, filters.toFilter])
  const [dateDraft, setDateDraft] = useState<DateFilterDraft>(() => ({
    from: toDateFieldValue(filters.fromFilter),
    to: toDateFieldValue(filters.toFilter),
    basedOn: dateFilterKey,
  }))
  const visibleDateDraft =
    dateDraft.basedOn === dateFilterKey
      ? dateDraft
      : {
          from: toDateFieldValue(filters.fromFilter),
          to: toDateFieldValue(filters.toFilter),
          basedOn: dateFilterKey,
        }
  const fromInvalid = isCompleteDate(visibleDateDraft.from) && !parseDate(visibleDateDraft.from)
  const toInvalid = isCompleteDate(visibleDateDraft.to) && !parseDate(visibleDateDraft.to)

  const updateDateDraft = (field: 'from' | 'to', value: string) => {
    setDateDraft({ ...visibleDateDraft, [field]: value, basedOn: dateFilterKey })
    const filterValue = toDateFilterValue(value)
    if (filterValue !== null && hasFourDigitYear(value)) {
      if (field === 'from') filters.onFromFilterChange(filterValue)
      else filters.onToFilterChange(filterValue)
    } else if (value.trim() === '') {
      if (field === 'from') filters.onFromFilterChange('')
      else filters.onToFilterChange('')
    }
  }

  return (
    <Collapsible.Root open={open} onOpenChange={(details) => onOpenChange(details.open)}>
      <Box
        display="grid"
        bg="bg.panel"
        gap="2"
        borderWidth="1px"
        borderColor="border"
        borderRadius="15px"
        p="6"
      >
        <Collapsible.Trigger display="flex" gap="2" alignItems="center">
          <Collapsible.Indicator transition="transform 0.2s" _open={{ transform: 'rotate(90deg)' }}>
            <LuChevronRight />
          </Collapsible.Indicator>
          <Text>{t('bodyStats.controls.title')}</Text>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Box display="grid" gap="3">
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
              <Field.Root invalid={fromInvalid}>
                <Field.Label>{t('bodyStats.controls.fromFilter')}</Field.Label>
                <DateField
                  label={t('bodyStats.controls.fromFilter')}
                  value={visibleDateDraft.from}
                  invalid={fromInvalid}
                  onChange={(value) => updateDateDraft('from', value)}
                />
                {fromInvalid && <Field.ErrorText>{t('bodyStats.controls.invalidDate')}</Field.ErrorText>}
              </Field.Root>
              <Field.Root invalid={toInvalid}>
                <Field.Label>{t('bodyStats.controls.toFilter')}</Field.Label>
                <DateField
                  label={t('bodyStats.controls.toFilter')}
                  value={visibleDateDraft.to}
                  invalid={toInvalid}
                  onChange={(value) => updateDateDraft('to', value)}
                />
                {toInvalid && <Field.ErrorText>{t('bodyStats.controls.invalidDate')}</Field.ErrorText>}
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

            <Grid
              templateColumns={{
                base: 'repeat(2, minmax(0, 1fr))',
                md: 'minmax(12rem, 1fr) repeat(4, max-content)',
              }}
              alignItems="center"
              gap="2"
            >
              <SavedViewPicker
                views={views}
                texts={viewTexts}
                saveBlocked={fromInvalid || toInvalid}
                selectProps={{ gridColumn: { base: '1 / -1', md: 'auto' } }}
              />
              <Button size="sm" variant="outline" onClick={filters.onResetTable}>
                {t('bodyStats.controls.resetTable')}
              </Button>
            </Grid>

            <SavedViewsFeedback views={views} texts={viewTexts} />
          </Box>
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}
