import { Box, Button, Field, Grid, Heading, HStack, Input, Stack, Textarea, type GridProps } from '@chakra-ui/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../../i18n/useFormat'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { DateTimeField } from '../../../components/DateTimeField'
import { FieldInfo } from '../../../components/FieldInfo'
import { FormDialog } from '../../../components/FormDialog'
import { NumberField } from '../../../components/NumberField'
import { ScaleField } from '../../../components/ScaleField'
import { EntityPickerField } from '../../../components/entity-picker/EntityPickerField'
import type { PickerOption } from '../../../components/entity-picker/pickerRows'
import { ManageTagsAndTypesLink } from '../../../components/ManageTagsAndTypesLink'
import { DurationField } from '../DurationField'
import {
  activityToValues,
  toInput,
  validate,
  type ActivityInputErrors,
  type ActivityInputValues,
} from '../activityInput'
import { ratingControl, ratingScales } from '../ratingScales'
import { useActivityMutations } from '../useActivityMutations'
import type { CalendarNode } from './useCalendarData'

interface Props {
  activity: CalendarNode
  types: readonly PickerOption[]
  bikes: readonly PickerOption[]
  gadgets: readonly PickerOption[]
  tags: readonly PickerOption[]
  onClose: () => void
  /** The activity was saved or deleted: the calendar reloads. */
  onChanged: () => void
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <Grid
      as="section"
      aria-labelledby={id}
      templateColumns={{ base: 'minmax(0, 1fr)', md: '8rem minmax(0, 1fr)' }}
      gapX="4"
      gapY="2"
      py="4"
      borderBottomWidth="1px"
      _first={{ pt: '0' }}
      _last={{ borderBottomWidth: '0', pb: '0' }}
    >
      <Heading id={id} as="h3" textStyle="sm" color="fg.muted">
        {title}
      </Heading>
      <Stack gap="3" minW="0">
        {children}
      </Stack>
    </Grid>
  )
}

function Columns({ children, ...props }: GridProps) {
  return (
    <Grid gap="3" alignItems="start" {...props}>
      {children}
    </Grid>
  )
}

const inColumns = (count: number) => `repeat(${count}, minmax(0, 1fr))`

/** Edits every value of an activity that the table lets you change. */
export function ActivityEditDialog({
  activity,
  types,
  bikes,
  gadgets,
  tags,
  onClose,
  onChanged,
}: Props) {
  const { t } = useTranslation()
  const format = useFormat()
  const mutations = useActivityMutations()
  const [values, setValues] = useState<ActivityInputValues>(() => activityToValues(activity))
  const [errors, setErrors] = useState<ActivityInputErrors>({})
  const [failedSaves, setFailedSaves] = useState(0)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const form = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (failedSaves === 0) return
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    invalid?.scrollIntoView?.({ block: 'center' })
    invalid?.focus()
  }, [failedSaves])

  const set = <K extends keyof ActivityInputValues>(key: K, value: ActivityInputValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }))

  const submit = () => {
    const found = validate(values, t)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFailedSaves((count) => count + 1)
      return
    }
    mutations.update(activity.id, toInput(values), {
      onSuccess: () => {
        onChanged()
        onClose()
      },
    })
  }

  const name = activity.name?.trim() || activity.description?.trim() || activity.type?.name || t('activities.untyped')

  return (
    <>
      <FormDialog
        open={!confirmingDelete}
        onOpenChange={(open) => !open && onClose()}
        title={t('activities.calendar.editTitle')}
        submitLabel={t('form.save')}
        busy={mutations.isUpdating}
        onSubmit={submit}
        size="xl"
        fullScreenOnPhone
        footerStart={
          <Button variant="outline" colorPalette="red" onClick={() => setConfirmingDelete(true)}>
            {t('activities.delete.action')}
          </Button>
        }
      >
        <Box ref={form}>
          <Section title={t('activities.form.sections.activity')}>
            <Field.Root invalid={!!errors.name}>
              <Field.Label>{t('activities.columns.name')}</Field.Label>
              <Input
                value={values.name}
                maxLength={150}
                onChange={(event) => set('name', event.target.value)}
              />
              <Field.ErrorText>{errors.name}</Field.ErrorText>
            </Field.Root>
            <Columns templateColumns={{ base: inColumns(1), md: 'minmax(0, 3fr) minmax(0, 2fr)' }}>
              <DateTimeField
                label={t('activities.form.date')}
                value={values.date}
                onChange={(value) => set('date', value)}
                error={errors.date}
                required
              />
              <EntityPickerField
                label={t('activities.columns.type')}
                value={values.typeId}
                onChange={(value) => set('typeId', value)}
                options={types}
                footer={<ManageTagsAndTypesLink />}
              />
            </Columns>
          </Section>
          <Section title={t('activities.form.sections.performance')}>
            <Columns templateColumns={{ base: inColumns(2), sm: inColumns(3), lg: inColumns(5) }}>
              <Field.Root required invalid={!!errors.duration}>
                <Field.Label>{t('activities.columns.duration')}</Field.Label>
                <DurationField
                  label={t('activities.columns.duration')}
                  value={values.duration}
                  onChange={(value) => set('duration', value)}
                  invalid={!!errors.duration}
                />
                <Field.ErrorText>{errors.duration}</Field.ErrorText>
              </Field.Root>
              <Field.Root invalid={!!errors.elapsedDuration}>
                <HStack gap="1">
                  <Field.Label>{t('activities.columns.elapsedTime')}</Field.Label>
                  <FieldInfo
                    field={t('activities.columns.elapsedTime')}
                    text={t('activities.form.elapsedTimeHint')}
                  />
                </HStack>
                <DurationField
                  label={t('activities.columns.elapsedTime')}
                  value={values.elapsedDuration}
                  onChange={(value) => set('elapsedDuration', value)}
                  invalid={!!errors.elapsedDuration}
                />
                <Field.HelperText srOnly>{t('activities.form.elapsedTimeHint')}</Field.HelperText>
                <Field.ErrorText>{errors.elapsedDuration}</Field.ErrorText>
              </Field.Root>
              <NumberField
                label={t('activities.columns.distance')}
                unit={t('activities.units.distance')}
                value={values.distance}
                onChange={(value) => set('distance', value)}
                error={errors.distance}
                required
              />
              <NumberField
                label={t('activities.columns.elevationGain')}
                unit={t('activities.units.elevation')}
                value={values.elevationGain}
                onChange={(value) => set('elevationGain', value)}
                error={errors.elevationGain}
              />
              <NumberField
                label={t('activities.columns.tss')}
                value={values.tss}
                onChange={(value) => set('tss', value)}
                error={errors.tss}
              />
            </Columns>
          </Section>
          <Section title={`${t('activities.form.sections.heartRate')} (${t('activities.units.heartRate')})`}>
            <Columns templateColumns={inColumns(3)}>
              <NumberField
                label={t('activities.columns.heartRateMin')}
                value={values.heartRateMin}
                onChange={(value) => set('heartRateMin', value)}
                error={errors.heartRateMin}
              />
              <NumberField
                label={t('activities.columns.heartRate')}
                value={values.heartRateAverage}
                onChange={(value) => set('heartRateAverage', value)}
                error={errors.heartRateAverage}
              />
              <NumberField
                label={t('activities.columns.heartRateMax')}
                value={values.heartRateMax}
                onChange={(value) => set('heartRateMax', value)}
                error={errors.heartRateMax}
              />
            </Columns>
          </Section>
          <Section title={t('activities.form.sections.feeling')}>
            <Columns templateColumns={{ base: inColumns(1), md: inColumns(3) }}>
              {(['effort', 'mood', 'wind'] as const).map((key) => (
                <ScaleField
                  key={key}
                  {...ratingControl(t, ratingScales[key])}
                  value={values[key]}
                  onChange={(value) => set(key, value)}
                  error={errors[key]}
                />
              ))}
            </Columns>
          </Section>
          <Section title={t('activities.form.sections.equipment')}>
            <Columns templateColumns={{ base: inColumns(1), md: inColumns(3) }}>
              <EntityPickerField
                label={t('activities.columns.bike')}
                value={values.bikeId}
                onChange={(value) => set('bikeId', value)}
                options={bikes}
              />
              {gadgets.length > 0 && (
                <EntityPickerField
                  multiple
                  chips
                  label={t('activities.columns.gadgets')}
                  value={values.gadgetIds}
                  onChange={(value) => set('gadgetIds', value)}
                  options={gadgets}
                />
              )}
              {tags.length > 0 && (
                <EntityPickerField
                  multiple
                  chips
                  label={t('activities.columns.tags')}
                  value={values.tagIds}
                  onChange={(value) => set('tagIds', value)}
                  options={tags}
                  footer={<ManageTagsAndTypesLink />}
                />
              )}
            </Columns>
          </Section>
          <Section title={t('activities.form.sections.notes')}>
            <Field.Root invalid={!!errors.description}>
              <Field.Label>{t('activities.columns.description')}</Field.Label>
              <Textarea
                value={values.description}
                onChange={(event) => set('description', event.target.value)}
              />
              <Field.ErrorText>{errors.description}</Field.ErrorText>
            </Field.Root>
          </Section>
        </Box>
      </FormDialog>
      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={(open) => setConfirmingDelete(open)}
        title={t('activities.delete.title')}
        description={t(
          activity.source === 'MERGED' ? 'activities.delete.description_merged' : 'activities.delete.description',
          { date: format.date(new Date(activity.date)), name },
        )}
        confirmLabel={t('activities.delete.confirm')}
        busy={mutations.isDeleting}
        onConfirm={() =>
          mutations.remove(activity.id, {
            onSettled: (removed) => {
              if (!removed) {
                setConfirmingDelete(false)
                return
              }
              onChanged()
              onClose()
            },
          })
        }
      />
    </>
  )
}
