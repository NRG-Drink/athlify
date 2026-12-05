import { formatDate, parseDate } from './dates'
import { dateFromKey, localDateKey } from './period'

/** Helpers shared by the create/edit forms: their inputs hold text, the API takes numbers. */

/** Twice the validated length, so an over-long value shows a message instead of being cut off. */
const OVERFLOW_FACTOR = 2

export const inputLimit = (validated: number) => validated * OVERFLOW_FACTOR

export const dateText = (key: string | null | undefined) =>
  key ? formatDate(dateFromKey(key)) : ''

export function dateKeyOf(text: string): string | null {
  const date = parseDate(text)
  return date ? localDateKey(date) : null
}

export function numberText(value: number | null | undefined): string {
  return value == null ? '' : String(value)
}

/**
 * The canonical text of a number field, used when the field is left: `42,50` becomes `42.5`.
 * Text that is not a number stays as typed, so its error message still makes sense.
 */
export function normalizeDecimal(raw: string): string {
  const value = parseDecimal(raw)
  return Number.isFinite(value) ? String(value) : raw
}

/** Parses user input with a decimal point or comma; `NaN` for anything that is not a number. */
export function parseDecimal(raw: string): number {
  const text = raw.trim().replace(',', '.')
  return text === '' ? NaN : Number(text)
}
