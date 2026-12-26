import type { TFunction } from 'i18next'
import { formatDate, parseDate } from '../../lib/dates'
import { localDateKey } from '../../lib/period'
import { equipmentLinkInput } from './eventEquipment'
import type { EventsRow } from './EventsGridTypes'

export interface EventFormValues {
  name: string
  /** `DD.MM.YYYY`. */
  startDate: string
  /** `DD.MM.YYYY`; empty for "no end date". */
  endDate: string
  /** Empty for "no type". */
  typeId: string
  /** Id of a bicycle or a gadget; empty for none. */
  equipmentId: string
  tagIds: string[]
  description: string
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>

const MAX_NAME_LENGTH = 100
const MAX_DESCRIPTION_LENGTH = 2000

const dateText = (value: unknown) =>
  typeof value === 'string' && value ? formatDate(new Date(`${value}T00:00`)) : ''

/** The values of an event, or those of a new one that starts on `today` (`YYYY-MM-DD`). */
export function toEventValues(row: EventsRow | undefined, today: string): EventFormValues {
  return {
    name: row?.name ?? '',
    startDate: dateText(row ? row.startDate : today),
    endDate: dateText(row?.endDate),
    typeId: row?.type?.id ?? '',
    equipmentId: row?.equipment?.id ?? '',
    tagIds: row?.tags.map(({ id }) => id) ?? [],
    description: row?.description ?? '',
  }
}

/** Mirrors the backend's `EventValidation`; the server stays authoritative. */
export function validateEvent(values: EventFormValues, t: TFunction): EventFormErrors {
  const errors: EventFormErrors = {}
  const start = parseDate(values.startDate)
  const end = parseDate(values.endDate)

  if (values.name.trim() === '') errors.name = t('form.errors.required')
  else if (values.name.trim().length > MAX_NAME_LENGTH)
    errors.name = t('events.form.errors.nameLength', { max: MAX_NAME_LENGTH })
  if (values.startDate.trim() === '') errors.startDate = t('form.errors.required')
  else if (!start) errors.startDate = t('form.errors.date')
  if (values.endDate.trim() !== '') {
    if (!end) errors.endDate = t('form.errors.date')
    else if (start && end < start) errors.endDate = t('events.form.errors.endBeforeStart')
  }
  if (values.description.length > MAX_DESCRIPTION_LENGTH)
    errors.description = t('events.form.errors.descriptionLength', { max: MAX_DESCRIPTION_LENGTH })
  return errors
}

/** Mutation input. Call only with values that passed `validateEvent`. */
export function toEventInput(values: EventFormValues, equipmentKind: string | undefined) {
  const end = parseDate(values.endDate)
  return {
    name: values.name.trim(),
    startDate: localDateKey(parseDate(values.startDate) ?? new Date(NaN)),
    endDate: end ? localDateKey(end) : null,
    typeId: values.typeId || null,
    ...equipmentLinkInput(
      values.equipmentId && equipmentKind
        ? { __typename: equipmentKind, id: values.equipmentId }
        : null,
    ),
    description: values.description.trim() || null,
    tagIds: values.tagIds,
  }
}
