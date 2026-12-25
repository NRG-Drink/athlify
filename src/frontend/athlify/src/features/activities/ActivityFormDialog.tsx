import { Box, Button, Field, HStack, Input, Textarea } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../i18n/useFormat'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DateTimeField } from '../../components/DateTimeField'
import { FieldInfo } from '../../components/FieldInfo'
import { FormColumns } from '../../components/FormColumns'
import { FormDialog } from '../../components/FormDialog'
import { FormSection } from '../../components/FormSection'
import { NumberField } from '../../components/NumberField'
import { ScaleField } from '../../components/ScaleField'
import { EntityPickerField } from '../../components/entity-picker/EntityPickerField'
import type { PickerOption } from '../../components/entity-picker/pickerRows'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import { DurationField } from './DurationField'
import {
  activityToValues,
  newActivityValues,
  toInput,
  validate,
  type ActivityInputErrors,
  type ActivityInputSource,
  type ActivityInputValues,
} from './activityInput'
import { gadgetIdsAfterBikeChange, type MountableGadget } from './mountedGadgets'
import { parseDateTime } from '../../lib/dates'
import { ratingControl, ratingScales } from './ratingScales'
import { useActivityMutations } from './useActivityMutations'
import type { ActivityRow } from './ActivitiesGridTypes'

/** What the form reads from an existing activity, whether it comes from the table or the calendar. */
export type ActivityFormSource = ActivityInputSource & { id: string; date: string; source: string }

interface Props {
  /** The activity to show and edit; without it the form adds a new one. */
  activity?: ActivityFormSource
  /** The type of the most recent activity: a new one starts with it. */
  latestTypeId?: string | null
  types: readonly PickerOption[]
  bikes: readonly PickerOption[]
  gadgets: readonly PickerOption[]
  /** The gadgets with their bicycles: choosing a bicycle adds the ones mounted on it. */
  mountable: readonly MountableGadget[]
  tags: readonly PickerOption[]
  onClose: () => void
  /** The activity was added or saved; `added` is the new one. */
  onSaved: (added?: ActivityRow) => void
  onDeleted: () => void
  /** Where the focus goes after a delete, since the button that opened the form is gone. */
  focusAfterDelete?: () => HTMLElement | null
}

/** Adds an activity, or shows and edits every value of an existing one. */
export function ActivityFormDialog({
  activity,
  latestTypeId,
  types,
  bikes,
  gadgets,
  mountable,
  tags,
  onClose,
  onSaved,
  onDeleted,
  focusAfterDelete,
}: Props) {
  const { t } = useTranslation()
  const format = useFormat()
  const mutations = useActivityMutations()
  const [values, setValues] = useState<ActivityInputValues>(() =>
    activity ? activityToValues(activity) : newActivityValues({ typeId: latestTypeId }),
  )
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

  const changeBike = (bikeId: string) =>
    setValues((current) => ({
      ...current,
      bikeId,
      gadgetIds: gadgetIdsAfterBikeChange({
        previousBikeId: current.bikeId,
        nextBikeId: bikeId,
        gadgetIds: current.gadgetIds,
        gadgets: mountable,
        activityDate: parseDateTime(current.date) ?? new Date(),
      }),
    }))

  const submit = () => {
    const found = validate(values, t)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFailedSaves((count) => count + 1)
      return
    }
    if (!activity) {
      mutations.create(toInput(values), {
        onSuccess: (added) => {
          onSaved(added)
          onClose()
        },
      })
      return
    }
    mutations.update(activity.id, toInput(values), {
      onSuccess: () => {
        onSaved()
        onClose()
      },
      onGone: () => {
        onDeleted()
        onClose()
      },
    })
  }

  const name =
    activity?.name?.trim() ||
    activity?.description?.trim() ||
    types.find((type) => type.id === activity?.type?.id)?.label ||
    t('activities.untyped')

  return (
    <>
      <FormDialog
        open={!confirmingDelete}
        onOpenChange={(open) => !open && onClose()}
        title={t(activity ? 'activities.calendar.editTitle' : 'activities.form.addTitle')}
        submitLabel={t('form.save')}
        busy={mutations.isSaving}
        onSubmit={submit}
        size="xl"
        fullScreenOnPhone
        footerStart={
          activity && (
            <Button variant="outline" colorPalette="red" onClick={() => setConfirmingDelete(true)}>
              {t('activities.delete.action')}
            </Button>
          )
        }
      >
        <Box ref={form}>
          <FormSection title={t('activities.form.sections.activity')}>
            <Field.Root invalid={!!errors.name}>
              <Field.Label>{t('activities.columns.name')}</Field.Label>
              <Input
                value={values.name}
                maxLength={150}
                onChange={(event) => set('name', event.target.value)}
              />
              <Field.ErrorText>{errors.name}</Field.ErrorText>
            </Field.Root>
            <FormColumns
              columns={1}
              templateColumns={{ md: 'minmax(0, 3fr) minmax(0, 2fr)', base: 'minmax(0, 1fr)' }}
            >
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
            </FormColumns>
          </FormSection>
          <FormSection title={t('activities.form.sections.performance')}>
            <FormColumns columns={{ base: 2, sm: 3, lg: 5 }}>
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
            </FormColumns>
          </FormSection>
          <FormSection
            title={`${t('activities.form.sections.heartRate')} (${t('activities.units.heartRate')})`}
          >
            <FormColumns columns={3}>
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
            </FormColumns>
          </FormSection>
          <FormSection title={t('activities.form.sections.feeling')}>
            <FormColumns columns={{ base: 1, md: 3 }}>
              {(['effort', 'mood', 'wind'] as const).map((key) => (
                <ScaleField
                  key={key}
                  {...ratingControl(t, ratingScales[key])}
                  value={values[key]}
                  onChange={(value) => set(key, value)}
                  error={errors[key]}
                />
              ))}
            </FormColumns>
          </FormSection>
          <FormSection title={t('activities.form.sections.equipment')}>
            <FormColumns columns={{ base: 1, md: 3 }}>
              <EntityPickerField
                label={t('activities.columns.bike')}
                value={values.bikeId}
                onChange={changeBike}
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
            </FormColumns>
          </FormSection>
          <FormSection title={t('activities.form.sections.notes')}>
            <Field.Root invalid={!!errors.description}>
              <Field.Label>{t('activities.columns.description')}</Field.Label>
              <Textarea
                value={values.description}
                onChange={(event) => set('description', event.target.value)}
              />
              <Field.ErrorText>{errors.description}</Field.ErrorText>
            </Field.Root>
          </FormSection>
        </Box>
      </FormDialog>
      {activity && (
        <ConfirmDialog
          open={confirmingDelete}
          onOpenChange={(open) => setConfirmingDelete(open)}
          title={t('activities.delete.title')}
          description={t(
            activity.source === 'MERGED'
              ? 'activities.delete.description_merged'
              : 'activities.delete.description',
            { date: format.date(new Date(activity.date)), name },
          )}
          confirmLabel={t('activities.delete.confirm')}
          busy={mutations.isDeleting}
          finalFocusEl={focusAfterDelete}
          onConfirm={() =>
            mutations.remove(activity.id, {
              onSettled: (removed) => {
                if (!removed) {
                  setConfirmingDelete(false)
                  return
                }
                onDeleted()
                onClose()
              },
            })
          }
        />
      )}
    </>
  )
}
