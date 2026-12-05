import type { TFunction } from 'i18next'
import { formatDate, parseDate } from '../../lib/dates'
import { mapFieldErrors, type GraphQLErrorLike } from '../../lib/fieldErrors'
import { parseDecimal } from '../../lib/formValues'
import { dateFromKey, localDateKey } from '../../lib/period'

/** Longest brand, model and nickname the server accepts. */
export const MAX_EQUIPMENT_NAME_LENGTH = 100
/** Longest description the server accepts. */
export const MAX_EQUIPMENT_DESCRIPTION_LENGTH = 2000
/** Largest price the database stores. */
export const MAX_PRICE = 99_999_999.99

export interface EquipmentFormValues {
  brand: string
  model: string
  nickname: string
  /** `DD.MM.YYYY` text. */
  purchaseDate: string
  /** `DD.MM.YYYY` text. */
  deactivationDate: string
  /** Typed with a decimal point or comma. */
  price: string
  description: string
  tagIds: string[]
}

export type EquipmentField = Exclude<keyof EquipmentFormValues, 'tagIds'>

export type EquipmentErrors = Partial<Record<EquipmentField, string>>

const EQUIPMENT_FIELDS: readonly EquipmentField[] = [
  'brand',
  'model',
  'nickname',
  'purchaseDate',
  'deactivationDate',
  'price',
  'description',
]

/** Fields inside the "more details" fold of the form. */
export const DETAIL_FIELDS: readonly EquipmentField[] = [
  'purchaseDate',
  'deactivationDate',
  'price',
  'description',
]

/** i18n key per server validation rule. */
const RULE_KEYS = {
  TOO_LONG: 'garage.validation.tooLong',
  PRICE_NEGATIVE: 'garage.validation.priceNegative',
  PRICE_TOO_LARGE: 'garage.validation.priceTooLarge',
  DEACTIVATION_BEFORE_PURCHASE: 'garage.validation.deactivationBeforePurchase',
}

export const emptyEquipmentValues: EquipmentFormValues = {
  brand: '',
  model: '',
  nickname: '',
  purchaseDate: '',
  deactivationDate: '',
  price: '',
  description: '',
  tagIds: [],
}

interface EquipmentRecord {
  brand: string
  model: string
  nickname: string | null | undefined
  purchaseDate: string | null | undefined
  deactivationDate: string | null | undefined
  price: number | null | undefined
  description: string | null | undefined
  tags: readonly { id: string }[]
}

const dateText = (key: string | null | undefined) => (key ? formatDate(dateFromKey(key)) : '')

export function toEquipmentValues(item: EquipmentRecord | null): EquipmentFormValues {
  if (!item) return emptyEquipmentValues
  return {
    brand: item.brand,
    model: item.model,
    nickname: item.nickname ?? '',
    purchaseDate: dateText(item.purchaseDate),
    deactivationDate: dateText(item.deactivationDate),
    price: item.price == null ? '' : String(item.price),
    description: item.description ?? '',
    tagIds: item.tags.map((tag) => tag.id),
  }
}

export function validateEquipment(values: EquipmentFormValues, t: TFunction): EquipmentErrors {
  const errors: EquipmentErrors = {}

  const checkText = (
    field: 'brand' | 'model' | 'nickname' | 'description',
    max: number,
    required: boolean,
  ) => {
    const text = values[field].trim()
    if (required && text === '') errors[field] = t('form.errors.required')
    else if (text.length > max) errors[field] = t('garage.validation.tooLong', { max })
  }
  checkText('brand', MAX_EQUIPMENT_NAME_LENGTH, true)
  checkText('model', MAX_EQUIPMENT_NAME_LENGTH, true)
  checkText('nickname', MAX_EQUIPMENT_NAME_LENGTH, false)
  checkText('description', MAX_EQUIPMENT_DESCRIPTION_LENGTH, false)

  if (values.price.trim() !== '') {
    const price = parseDecimal(values.price)
    if (!Number.isFinite(price)) errors.price = t('form.errors.number')
    else if (price < 0) errors.price = t('garage.validation.priceNegative')
    else if (price > MAX_PRICE) errors.price = t('garage.validation.priceTooLarge')
  }

  for (const field of ['purchaseDate', 'deactivationDate'] as const) {
    if (values[field].trim() !== '' && !parseDate(values[field]))
      errors[field] = t('garage.validation.invalidDate')
  }

  const purchased = parseDate(values.purchaseDate)
  const deactivated = parseDate(values.deactivationDate)
  if (purchased && deactivated && deactivated < purchased)
    errors.deactivationDate = t('garage.validation.deactivationBeforePurchase')

  return errors
}

export function toEquipmentInput(values: EquipmentFormValues) {
  const optional = (text: string) => text.trim() || null
  const dateKey = (text: string) => {
    const date = parseDate(text)
    return date ? localDateKey(date) : null
  }
  return {
    brand: values.brand.trim(),
    model: values.model.trim(),
    nickname: optional(values.nickname),
    purchaseDate: dateKey(values.purchaseDate),
    deactivationDate: dateKey(values.deactivationDate),
    price: values.price.trim() === '' ? null : parseDecimal(values.price),
    description: optional(values.description),
    tagIds: values.tagIds,
  }
}

export function mapEquipmentErrors(errors: readonly GraphQLErrorLike[]) {
  return mapFieldErrors(errors, EQUIPMENT_FIELDS, {}, RULE_KEYS)
}
