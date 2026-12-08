import { Button, Field, Grid, Input, Stack, Textarea } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../../i18n/useFormat'
import { Checklist } from '../../../components/Checklist'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { DateTimeField } from '../../../components/DateTimeField'
import { FormDialog } from '../../../components/FormDialog'
import { NumberField } from '../../../components/NumberField'
import { SelectField } from '../../../components/SelectField'
import { DurationField } from '../DurationField'
import { moods, winds, type FilterOption } from '../activityFilters'
import { enumOptions } from '../activityFormatting'
import {
  activityToValues,
  toInput,
  validate,
  type ActivityInputErrors,
  type ActivityInputValues,
} from '../activityInput'
import { useActivityMutations } from '../useActivityMutations'
import type { CalendarNode } from './useCalendarData'

interface Props {
  activity: CalendarNode
  types: readonly FilterOption[]
  bikes: readonly FilterOption[]
  gadgets: readonly FilterOption[]
  tags: readonly FilterOption[]
  onClose: () => void
  /** The activity was saved or deleted: the calendar reloads. */
  onChanged: () => void
}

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
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const set = <K extends keyof ActivityInputValues>(key: K, value: ActivityInputValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }))

  const submit = () => {
    const found = validate(values, t)
    setErrors(found)
    if (Object.keys(found).length > 0) return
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
        size="lg"
      >
        <Stack gap="4">
          <DateTimeField
            label={t('activities.form.date')}
            value={values.date}
            onChange={(value) => set('date', value)}
            error={errors.date}
            required
          />
          <SelectField
            label={t('activities.columns.type')}
            value={values.typeId}
            onChange={(value) => set('typeId', value)}
            emptyLabel="—"
            options={types}
          />
          <Grid templateColumns="repeat(2, minmax(0, 1fr))" gap="3">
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
              <Field.Label>{t('activities.columns.elapsedTime')}</Field.Label>
              <DurationField
                label={t('activities.columns.elapsedTime')}
                value={values.elapsedDuration}
                onChange={(value) => set('elapsedDuration', value)}
                invalid={!!errors.elapsedDuration}
              />
              <Field.HelperText>{t('activities.form.elapsedTimeHint')}</Field.HelperText>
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
            <SelectField
              label={t('activities.columns.bike')}
              value={values.bikeId}
              onChange={(value) => set('bikeId', value)}
              emptyLabel="—"
              options={bikes}
            />
            <NumberField
              label={t('activities.columns.heartRateMin')}
              unit={t('activities.units.heartRate')}
              value={values.heartRateMin}
              onChange={(value) => set('heartRateMin', value)}
              error={errors.heartRateMin}
            />
            <NumberField
              label={t('activities.columns.heartRate')}
              unit={t('activities.units.heartRate')}
              value={values.heartRateAverage}
              onChange={(value) => set('heartRateAverage', value)}
              error={errors.heartRateAverage}
            />
            <NumberField
              label={t('activities.columns.heartRateMax')}
              unit={t('activities.units.heartRate')}
              value={values.heartRateMax}
              onChange={(value) => set('heartRateMax', value)}
              error={errors.heartRateMax}
            />
            <NumberField
              label={t('activities.columns.effort')}
              unit={t('activities.units.effort')}
              value={values.effort}
              onChange={(value) => set('effort', value)}
              error={errors.effort}
            />
            <SelectField
              label={t('activities.columns.mood')}
              value={values.mood}
              onChange={(value) => set('mood', (value || '') as ActivityInputValues['mood'])}
              emptyLabel="—"
              options={enumOptions(t, 'moods', moods)}
            />
            <SelectField
              label={t('activities.columns.wind')}
              value={values.wind}
              onChange={(value) => set('wind', (value || '') as ActivityInputValues['wind'])}
              emptyLabel="—"
              options={enumOptions(t, 'winds', winds)}
            />
          </Grid>
          {gadgets.length > 0 && (
            <Field.Root>
              <Field.Label>{t('activities.columns.gadgets')}</Field.Label>
              <Checklist
                label={t('activities.columns.gadgets')}
                options={gadgets}
                value={values.gadgetIds}
                onChange={(value) => set('gadgetIds', value)}
                searchable
              />
            </Field.Root>
          )}
          {tags.length > 0 && (
            <Field.Root>
              <Field.Label>{t('activities.columns.tags')}</Field.Label>
              <Checklist
                label={t('activities.columns.tags')}
                options={tags}
                value={values.tagIds}
                onChange={(value) => set('tagIds', value)}
                searchable
              />
            </Field.Root>
          )}
          <Field.Root invalid={!!errors.name}>
            <Field.Label>{t('activities.columns.name')}</Field.Label>
            <Input
              value={values.name}
              maxLength={150}
              onChange={(event) => set('name', event.target.value)}
            />
            <Field.ErrorText>{errors.name}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={!!errors.description}>
            <Field.Label>{t('activities.columns.description')}</Field.Label>
            <Textarea
              value={values.description}
              onChange={(event) => set('description', event.target.value)}
            />
            <Field.ErrorText>{errors.description}</Field.ErrorText>
          </Field.Root>
          <Button
            alignSelf="start"
            variant="outline"
            colorPalette="red"
            onClick={() => setConfirmingDelete(true)}
          >
            {t('activities.delete.action')}
          </Button>
        </Stack>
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
