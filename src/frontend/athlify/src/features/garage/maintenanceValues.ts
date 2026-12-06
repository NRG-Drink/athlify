import type { TFunction } from 'i18next'
import { parseDate } from '../../lib/dates'
import {
  mapFieldErrors,
  type GraphQLErrorLike,
  type MappedFieldErrors,
} from '../../lib/fieldErrors'
import { dateKeyOf, dateText, numberText, parseDecimal } from '../../lib/formValues'
import { localDateKey } from '../../lib/period'
import type { EquipmentKind, MaintenanceCycle } from './garageTypes'
import type { useGarageMutationsCreateCycleMutation } from './__generated__/useGarageMutationsCreateCycleMutation.graphql'

/** Longest cycle name the server accepts. */
export const MAX_CYCLE_NAME_LENGTH = 100
/** Longest cycle description the server accepts. */
export const MAX_CYCLE_DESCRIPTION_LENGTH = 2000
/** Largest day interval the API's 32-bit integer holds. */
const MAX_INTERVAL_DAYS = 2_147_483_647

export type MaintenanceCycleInput =
  useGarageMutationsCreateCycleMutation['variables']['maintenanceCycle']

export interface MaintenanceFormValues {
  name: string
  /** `vehicle:<id>`, `gadget:<id>` or empty. */
  equipment: string
  /** Typed with a decimal point or comma. */
  intervalDistance: string
  intervalDays: string
  /** `DD.MM.YYYY` text. */
  lastServiceDate: string
  description: string
}

export type MaintenanceField = keyof MaintenanceFormValues

export type MaintenanceErrors = Partial<Record<MaintenanceField, string>>

/** Field names as the server reports them; it names a missing bicycle or gadget `vehicleId`. */
const SERVER_FIELDS = [
  'name',
  'vehicleId',
  'intervalDistance',
  'intervalDays',
  'lastServiceDate',
  'description',
] as const

/** i18n key per server validation rule. */
const RULE_KEYS = {
  TOO_LONG: 'garage.validation.tooLong',
  INTERVAL_REQUIRED: 'garage.validation.intervalRequired',
  INTERVAL_NOT_POSITIVE: 'garage.validation.intervalNotPositive',
  DATE_IN_FUTURE: 'garage.validation.serviceDateInFuture',
  EXACTLY_ONE_PARENT: 'garage.validation.equipmentRequired',
}

export const equipmentValue = (kind: EquipmentKind, id: string) => `${kind}:${id}`

export function toMaintenanceValues(cycle: MaintenanceCycle | null): MaintenanceFormValues {
  const parent = cycle?.vehicle
    ? equipmentValue('vehicle', cycle.vehicle.id)
    : cycle?.gadget
      ? equipmentValue('gadget', cycle.gadget.id)
      : ''
  return {
    name: cycle?.name ?? '',
    equipment: parent,
    intervalDistance: numberText(cycle?.intervalDistance),
    intervalDays: numberText(cycle?.intervalDays),
    lastServiceDate: dateText(cycle?.lastServiceDate),
    description: cycle?.description ?? '',
  }
}

export function serviceDateError(text: string, t: TFunction): string | null {
  const date = parseDate(text)
  if (!date) return t('garage.validation.invalidDate')
  return localDateKey(date) > localDateKey(new Date())
    ? t('garage.validation.serviceDateInFuture')
    : null
}

export function validateMaintenance(
  values: MaintenanceFormValues,
  t: TFunction,
): MaintenanceErrors {
  const errors: MaintenanceErrors = {}

  const name = values.name.trim()
  if (name === '') errors.name = t('garage.validation.nameRequired')
  else if (name.length > MAX_CYCLE_NAME_LENGTH)
    errors.name = t('garage.validation.tooLong', { max: MAX_CYCLE_NAME_LENGTH })

  if (values.equipment === '') errors.equipment = t('garage.validation.equipmentRequired')

  const distance = values.intervalDistance.trim()
  if (distance !== '') {
    const kilometres = parseDecimal(distance)
    if (!Number.isFinite(kilometres)) errors.intervalDistance = t('form.errors.number')
    else if (kilometres <= 0) errors.intervalDistance = t('garage.validation.intervalNotPositive')
  }

  const days = values.intervalDays.trim()
  if (days !== '') {
    const count = parseDecimal(days)
    if (!Number.isFinite(count)) errors.intervalDays = t('form.errors.number')
    else if (!Number.isInteger(count) || count > MAX_INTERVAL_DAYS)
      errors.intervalDays = t('form.errors.integer')
    else if (count <= 0) errors.intervalDays = t('garage.validation.intervalNotPositive')
  }

  if (distance === '' && days === '')
    errors.intervalDistance = t('garage.validation.intervalRequired')

  if (values.lastServiceDate.trim() !== '') {
    const message = serviceDateError(values.lastServiceDate, t)
    if (message) errors.lastServiceDate = message
  }

  if (values.description.trim().length > MAX_CYCLE_DESCRIPTION_LENGTH)
    errors.description = t('garage.validation.tooLong', { max: MAX_CYCLE_DESCRIPTION_LENGTH })

  return errors
}

export function toMaintenanceInput(values: MaintenanceFormValues): MaintenanceCycleInput {
  const [kind, id] = values.equipment.split(':')
  const optionalNumber = (text: string) => (text.trim() === '' ? null : parseDecimal(text))
  return {
    vehicleId: kind === 'vehicle' ? id : null,
    gadgetId: kind === 'gadget' ? id : null,
    name: values.name.trim(),
    intervalDistance: optionalNumber(values.intervalDistance),
    intervalDays: optionalNumber(values.intervalDays),
    lastServiceDate: dateKeyOf(values.lastServiceDate),
    description: values.description.trim() || null,
  }
}

export function serviceInput(cycle: MaintenanceCycle, date: string): MaintenanceCycleInput {
  return {
    vehicleId: cycle.vehicle?.id ?? null,
    gadgetId: cycle.gadget?.id ?? null,
    name: cycle.name,
    intervalDistance: cycle.intervalDistance,
    intervalDays: cycle.intervalDays,
    lastServiceDate: date,
    description: cycle.description,
  }
}

export function mapMaintenanceErrors(
  errors: readonly GraphQLErrorLike[],
): MappedFieldErrors<MaintenanceField> {
  const { fieldErrors, fieldValues, general } = mapFieldErrors(errors, SERVER_FIELDS, {}, RULE_KEYS)
  const { vehicleId: equipment, ...others } = fieldErrors
  return {
    fieldErrors: equipment ? { ...others, equipment } : others,
    fieldValues,
    general,
  }
}
