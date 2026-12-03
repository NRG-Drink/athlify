import { Box, Button, Collapsible, Field, Flex, Stack, Text } from '@chakra-ui/react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronRight } from 'react-icons/lu'
import type { ChecklistOption } from '../../components/Checklist'
import { BorderedGroup } from '../../components/BorderedGroup'
import { DateField } from '../../components/DateField'
import { groupings } from '../../lib/aggregate'
import { compareModes, type CompareMode } from '../../lib/compareRange'
import { parseDate } from '../../lib/dates'
import { localDateKey, periods } from '../../lib/period'
import { toggleId } from '../../lib/ids'
import { SavedViewsFeedback } from '../../components/saved-views/SavedViewsFeedback'
import { SavedViewPicker } from '../../components/saved-views/SavedViewPicker'
import type { SavedViewTexts } from '../../components/saved-views/savedViewTexts'
import {
  maxSavedViewsPerScope,
  type SavedViewControls,
} from '../../components/saved-views/useSavedViews'
import type { DashboardView } from './dashboardPreferences'
import {
  ALL_SINCE,
  dashboardLayouts,
  type DashboardState,
  type DashboardStateActions,
} from './useDashboardPageState'

interface DashboardFiltersProps {
  state: DashboardState & DashboardStateActions
  tags: readonly ChecklistOption[]
  hasMoreTags: boolean
  views: SavedViewControls<DashboardView>
  open: boolean
  onOpenChange: (open: boolean) => void
}

function toFieldValue(key: string): string {
  if (key === ALL_SINCE) return ''
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return match ? `${match[3]}.${match[2]}.${match[1]}` : ''
}

const isCompleteDate = (value: string) => /^\d{1,2}\.\d{1,2}\.(?:\d{2}|\d{4})$/.test(value.trim())
const hasFourDigitYear = (value: string) => /^\d{1,2}\.\d{1,2}\.\d{4}$/.test(value.trim())

interface RangeFieldProps {
  label: string
  committed: string
  onCommit: (key: string) => void
}

/** A date field that keeps the typed text and commits to the URL once it is a full valid date. */
function RangeField({ label, committed, onCommit }: RangeFieldProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<{ text: string; basedOn: string }>({
    text: toFieldValue(committed),
    basedOn: committed,
  })
  const text = draft.basedOn === committed ? draft.text : toFieldValue(committed)
  const invalid = isCompleteDate(text) && !parseDate(text)

  const change = (value: string) => {
    setDraft({ text: value, basedOn: committed })
    const date = parseDate(value)
    if (date && hasFourDigitYear(value)) onCommit(localDateKey(date))
  }

  return (
    <Field.Root invalid={invalid} w={{ base: 'full', sm: '10rem' }}>
      <Field.Label fontSize="xs">{label}</Field.Label>
      <DateField label={label} value={text} invalid={invalid} onChange={change} />
      {invalid && <Field.ErrorText>{t('dashboard.filters.invalidDate')}</Field.ErrorText>}
    </Field.Root>
  )
}

interface ChipGroupProps {
  label: string
  children: ReactNode
}

/** A small label followed by its toggle buttons on one line; wraps on narrow screens. */
function ChipGroup({ label, children }: ChipGroupProps) {
  return (
    <Flex role="group" aria-label={label} align="center" wrap="wrap" gap="1.5">
      <Text textStyle="kicker" color="fg.muted" me="1" minW={{ md: '6.5rem' }}>
        {label}
      </Text>
      {children}
    </Flex>
  )
}

/** The dashboard's filters: preset, period, comparison range, activity type, tags and grouping. */
export function DashboardFilters({
  state,
  tags,
  hasMoreTags,
  views,
  open,
  onOpenChange,
}: DashboardFiltersProps) {
  const { t } = useTranslation()
  const viewTexts: SavedViewTexts = {
    group: t('dashboard.filters.preset'),
    select: t('dashboard.filters.preset'),
    none: t('dashboard.filters.presetChoose'),
    loading: t('dashboard.filters.presetLoading'),
    name: t('dashboard.filters.presetName'),
    duplicateName: t('dashboard.filters.presetDuplicate'),
    create: t('dashboard.filters.presetCreate'),
    createTitle: t('dashboard.filters.presetCreateTitle'),
    createSubmit: t('dashboard.filters.presetCreateSubmit'),
    copy: t('dashboard.filters.presetCopy'),
    reset: t('dashboard.filters.presetReset'),
    save: t('dashboard.filters.presetSave'),
    saveTitle: t('dashboard.filters.presetSaveTitle'),
    saveDescription: t('dashboard.filters.presetSaveDescription'),
    saveSubmit: t('dashboard.filters.presetSaveSubmit'),
    delete: t('dashboard.filters.presetDelete'),
    deleteTitle: t('dashboard.filters.presetDeleteTitle'),
    deleteDescription: t('dashboard.filters.presetDeleteDescription'),
    discardTitle: t('dashboard.filters.presetDiscardTitle'),
    discardDescription: t('dashboard.filters.presetDiscardDescription'),
    discardSubmit: t('dashboard.filters.presetDiscardSubmit'),
    modified: t('dashboard.filters.presetModified'),
    created: t('dashboard.filters.presetCreated'),
    copied: t('dashboard.filters.presetCopied'),
    updated: t('dashboard.filters.presetUpdated'),
    deleted: t('dashboard.filters.presetDeleted'),
    loadFailed: t('dashboard.filters.presetLoadFailed'),
    saveFailed: t('dashboard.filters.presetSaveFailed'),
    updateFailed: t('dashboard.filters.presetUpdateFailed'),
    nameTaken: t('dashboard.filters.presetNameTaken'),
    deleteFailed: t('dashboard.filters.presetDeleteFailed'),
    limitReached: t('dashboard.filters.presetLimitReached', { max: maxSavedViewsPerScope }),
  }
  const unbounded = state.range.from === ALL_SINCE
  const compareMode = state.compare?.mode
  const compareOptions: readonly (CompareMode | 'off')[] = ['off', ...compareModes]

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
          <Text>{t('dashboard.filters.title')}</Text>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Stack gap="3">
            <Flex wrap="wrap" align="end" columnGap="4" rowGap="2">
              <Box w={{ base: 'full', md: 'auto' }}>
                <SavedViewPicker views={views} texts={viewTexts} size="sm" />
              </Box>
              <Button size="sm" variant="ghost" onClick={state.reset}>
                {t('dashboard.filters.reset')}
              </Button>
            </Flex>
            <SavedViewsFeedback views={views} texts={viewTexts} />

            <BorderedGroup label={t('savedViews.filterGroup')}>
              <Stack gap="3">
                <Flex wrap="wrap" align="end" columnGap="4" rowGap="2">
                  <ChipGroup label={t('dashboard.filters.period')}>
                    {periods.map((period) => (
                      <Button
                        key={period}
                        size="xs"
                        variant={state.period === period ? 'solid' : 'outline'}
                        aria-pressed={state.period === period}
                        onClick={() => state.setPeriod(period)}
                      >
                        {t(`dashboard.filters.periods.${period}`)}
                      </Button>
                    ))}
                  </ChipGroup>
                  <Flex gap="2" w={{ base: 'full', sm: 'auto' }}>
                    <RangeField
                      label={t('dashboard.filters.from')}
                      committed={state.range.from}
                      onCommit={state.setFrom}
                    />
                    <RangeField
                      label={t('dashboard.filters.to')}
                      committed={state.range.to}
                      onCommit={state.setTo}
                    />
                  </Flex>
                </Flex>

                <Flex wrap="wrap" align="end" columnGap="4" rowGap="2">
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
                          onClick={() =>
                            state.setCompareMode(option === 'off' ? undefined : option)
                          }
                        >
                          {t(`dashboard.filters.compareModes.${option}`)}
                        </Button>
                      )
                    })}
                  </ChipGroup>
                </Flex>
                {unbounded && (
                  <Text fontSize="xs" color="fg.muted">
                    {t('dashboard.filters.compareAllHint')}
                  </Text>
                )}

                <Stack gap="2">
                  <ChipGroup label={t('dashboard.filters.type')}>
                    <Button
                      size="xs"
                      variant={state.indoor ? 'solid' : 'outline'}
                      aria-pressed={state.indoor}
                      onClick={() => state.setIndoor(!state.indoor)}
                    >
                      {t('dashboard.filters.indoor')}
                    </Button>
                    <Button
                      size="xs"
                      variant={state.outdoor ? 'solid' : 'outline'}
                      aria-pressed={state.outdoor}
                      onClick={() => state.setOutdoor(!state.outdoor)}
                    >
                      {t('dashboard.filters.outdoor')}
                    </Button>
                  </ChipGroup>

                  <ChipGroup label={t('dashboard.filters.grouping')}>
                    {groupings.map((grouping) => (
                      <Button
                        key={grouping}
                        size="xs"
                        variant={state.grouping === grouping ? 'solid' : 'outline'}
                        aria-pressed={state.grouping === grouping}
                        onClick={() => state.setGrouping(grouping)}
                      >
                        {t(`dashboard.grouping.${grouping}`)}
                      </Button>
                    ))}
                  </ChipGroup>

                  <ChipGroup label={t('dashboard.filters.layout')}>
                    {dashboardLayouts.map((layout) => (
                      <Button
                        key={layout}
                        size="xs"
                        variant={state.layout === layout ? 'solid' : 'outline'}
                        aria-pressed={state.layout === layout}
                        onClick={() => state.setLayout(layout)}
                      >
                        {t(`dashboard.filters.layouts.${layout}`)}
                      </Button>
                    ))}
                  </ChipGroup>

                  {tags.length > 0 && (
                    <ChipGroup label={t('dashboard.filters.tags')}>
                      {tags.map(({ id, label }) => {
                        const selected = state.filters.tagIds?.includes(id) ?? false
                        return (
                          <Button
                            key={id}
                            size="xs"
                            variant={selected ? 'solid' : 'outline'}
                            aria-pressed={selected}
                            onClick={() =>
                              state.setTagIds(toggleId(state.filters.tagIds ?? [], id))
                            }
                          >
                            {label}
                          </Button>
                        )
                      })}
                      {hasMoreTags && (
                        <Text fontSize="xs" color="fg.muted">
                          {t('checklist.moreOptions')}
                        </Text>
                      )}
                    </ChipGroup>
                  )}
                </Stack>
              </Stack>
            </BorderedGroup>
          </Stack>
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}
