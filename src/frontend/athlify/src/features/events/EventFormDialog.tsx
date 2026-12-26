import { Box, Button, Field, Input, Textarea } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { graphql, useMutation } from 'react-relay'
import { DateField } from '../../components/DateField'
import { FormColumns } from '../../components/FormColumns'
import { FormDialog } from '../../components/FormDialog'
import { FormSection } from '../../components/FormSection'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import { EntityPickerField } from '../../components/entity-picker/EntityPickerField'
import type { PickerOption } from '../../components/entity-picker/pickerRows'
import { toaster } from '../../components/ui/toaster'
import { localDateKey } from '../../lib/period'
import type { EventFormDialogCreateMutation } from './__generated__/EventFormDialogCreateMutation.graphql'
import type { EventsGridUpdateMutation } from './__generated__/EventsGridUpdateMutation.graphql'
import {
  toEventInput,
  toEventValues,
  validateEvent,
  type EventFormErrors,
  type EventFormValues,
} from './eventForm'
import type { EventsRow } from './EventsGridTypes'
import { updateEventMutation } from './useEventsCellEdit'

const createMutation = graphql`
  mutation EventFormDialogCreateMutation($event: EventInput!) {
    createEvent(event: $event) {
      id
      name
      startDate
      endDate
      description
      type {
        id
        name
        color
      }
      tags {
        id
        name
      }
      equipment {
        __typename
        id
        brand
        model
        nickname
        deactivationDate
      }
    }
  }
`

interface Props {
  /** The event to show and edit; without it the form adds a new one. */
  row?: EventsRow
  types: readonly PickerOption[]
  tags: readonly PickerOption[]
  /** Bicycles and gadgets; an event is linked to one of them at most. */
  equipment: readonly (PickerOption & { kind: string })[]
  /** While the delete confirmation is open: the form steps aside and keeps what was typed. */
  hidden: boolean
  onClose: () => void
  /** The event was added or saved; `added` is the new one. */
  onSaved: (added?: EventsRow) => void
  onDelete: (row: EventsRow) => void
}

/** Adds an event, or shows and edits every value of an existing one. */
export function EventFormDialog({
  row,
  types,
  tags,
  equipment,
  hidden,
  onClose,
  onSaved,
  onDelete,
}: Props) {
  const { t } = useTranslation()
  const [commitCreate, isCreating] = useMutation<EventFormDialogCreateMutation>(createMutation)
  const [commitUpdate, isUpdating] = useMutation<EventsGridUpdateMutation>(updateEventMutation)
  const [values, setValues] = useState<EventFormValues>(() =>
    toEventValues(row, localDateKey(new Date())),
  )
  const [errors, setErrors] = useState<EventFormErrors>({})
  const [failedSaves, setFailedSaves] = useState(0)
  const form = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (failedSaves === 0) return
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    invalid?.scrollIntoView?.({ block: 'center' })
    invalid?.focus()
  }, [failedSaves])

  const set = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }))

  const fail = (key: string): void => {
    toaster.create({ type: 'error', title: t(key) })
  }

  const submit = () => {
    const found = validateEvent(values, t)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFailedSaves((count) => count + 1)
      return
    }
    const kind = equipment.find((option) => option.id === values.equipmentId)?.kind
    const event = toEventInput(values, kind)
    if (!row) {
      commitCreate({
        variables: { event },
        onCompleted: (response, errors) => {
          if (errors?.length || !response.createEvent) {
            fail('events.add.failed')
            return
          }
          onSaved(response.createEvent)
          onClose()
        },
        onError: () => fail('events.add.failed'),
      })
      return
    }
    commitUpdate({
      variables: { id: row.id, event },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.updateEvent) {
          fail('events.edit.saveFailed')
          return
        }
        toaster.create({ type: 'success', title: t('events.edit.saved') })
        onSaved()
        onClose()
      },
      onError: () => fail('events.edit.saveFailed'),
    })
  }

  return (
    <FormDialog
      open={!hidden}
      onOpenChange={(open) => !open && onClose()}
      title={t(row ? 'events.form.editTitle' : 'events.add.open')}
      submitLabel={t('form.save')}
      busy={isCreating || isUpdating}
      onSubmit={submit}
      size="xl"
      fullScreenOnPhone
      footerStart={
        row && (
          <Button variant="outline" colorPalette="red" onClick={() => onDelete(row)}>
            {t('events.delete.action')}
          </Button>
        )
      }
    >
      <Box ref={form}>
        <FormSection title={t('events.form.sections.event')}>
          <Field.Root required invalid={!!errors.name}>
            <Field.Label>{t('events.columns.name')}</Field.Label>
            <Input value={values.name} onChange={(event) => set('name', event.target.value)} />
            <Field.ErrorText>{errors.name}</Field.ErrorText>
          </Field.Root>
          <FormColumns columns={{ base: 1, sm: 2, md: 3 }}>
            {(['startDate', 'endDate'] as const).map((key) => (
              <Field.Root key={key} required={key === 'startDate'} invalid={!!errors[key]}>
                <Field.Label>{t(`events.columns.${key}`)}</Field.Label>
                <DateField
                  label={t(`events.columns.${key}`)}
                  value={values[key]}
                  onChange={(value) => set(key, value)}
                  invalid={!!errors[key]}
                />
                <Field.ErrorText>{errors[key]}</Field.ErrorText>
              </Field.Root>
            ))}
            <EntityPickerField
              label={t('events.columns.type')}
              value={values.typeId}
              onChange={(value) => set('typeId', value)}
              options={types}
              footer={<ManageTagsAndTypesLink />}
            />
          </FormColumns>
        </FormSection>
        <FormSection title={t('events.form.sections.equipment')}>
          <FormColumns columns={{ base: 1, md: 2 }}>
            <EntityPickerField
              label={t('events.columns.equipment')}
              value={values.equipmentId}
              onChange={(value) => set('equipmentId', value)}
              options={equipment}
            />
            {tags.length > 0 && (
              <EntityPickerField
                multiple
                chips
                label={t('events.columns.tags')}
                value={values.tagIds}
                onChange={(value) => set('tagIds', value)}
                options={tags}
                footer={<ManageTagsAndTypesLink />}
              />
            )}
          </FormColumns>
        </FormSection>
        <FormSection title={t('events.form.sections.notes')}>
          <Field.Root invalid={!!errors.description}>
            <Field.Label>{t('events.columns.description')}</Field.Label>
            <Textarea
              value={values.description}
              onChange={(event) => set('description', event.target.value)}
            />
            <Field.ErrorText>{errors.description}</Field.ErrorText>
          </Field.Root>
        </FormSection>
      </Box>
    </FormDialog>
  )
}
