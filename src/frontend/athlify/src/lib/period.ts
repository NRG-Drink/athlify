import { resolveRelativeDate } from './relativeDate'

/** Range start for "all": earlier than any measurement; the page cuts it at the first data. */
export const ALL_SINCE = '1900-01-01'

/** Where the time range of Activities, Body-Stats and Events starts until another one is chosen. */
export const DEFAULT_FROM = 'now-7d'

/** Rolling ranges a Dashboard view or link can name, resolved against today. */
export const periods = ['42d', 'ytd', 'firstHalf', 'secondHalf', 'fullYear', 'all'] as const

export type Period = (typeof periods)[number]

export const aggregations = ['none', 'day', 'week', 'month', 'year'] as const

export type Aggregation = (typeof aggregations)[number]

export function parseAggregation(raw: string | null): Aggregation {
  return aggregations.find((aggregation) => aggregation === raw) ?? 'day'
}

/** Reads a period from user-controlled input (for example a URL parameter); unknown values fall back. */
export function parsePeriod(raw: string | null, fallback: Period): Period {
  return periods.find((period) => period === raw) ?? fallback
}

export function periodRange(period: Period, now: Date): DateRange {
  const year = now.getFullYear()
  const today = localDateKey(now)
  const day = (month: number, date: number) => localDateKey(new Date(year, month, date))
  switch (period) {
    case '42d':
      return {
        from: localDateKey(new Date(year, now.getMonth(), now.getDate() - 41)),
        to: today,
      }
    case 'ytd':
      return { from: day(0, 1), to: today }
    case 'firstHalf':
      return { from: day(0, 1), to: day(5, 30) }
    case 'secondHalf':
      return { from: day(6, 1), to: day(11, 31) }
    case 'fullYear':
      return { from: day(0, 1), to: day(11, 31) }
    case 'all':
      return { from: ALL_SINCE, to: today }
  }
}

export interface DateRange {
  from: string
  to: string
}

export type DateRangeValidation =
  | { valid: true; range: DateRange }
  | { valid: false; error: 'missing' | 'invalidDate' | 'fromAfterTo' }

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export const localDateKey = (date: Date): string =>
  `${date.getFullYear().toString().padStart(4, '0')}-${(date.getMonth() + 1)
    .toString()
    .padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`

/**
 * Turns a relative date expression such as `now-7d` into the local `YYYY-MM-DD` of that moment.
 * Anything else, including an absolute date or text that is not a date, is returned unchanged.
 */
export function resolveDateKey(value: string, now = new Date()): string {
  const resolved = resolveRelativeDate(value, now)
  return resolved ? localDateKey(resolved) : value
}

/** `2026-01-01`, the first day of the year of `date`. */
export const yearStartKey = (date: Date): string => `${date.getFullYear()}-01-01`

export function dateFromKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function defaultDateRange(today: Date): DateRange {
  return periodRange('42d', today)
}

function isValidDateString(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export function validateDateRange(
  rawFrom: string,
  rawTo: string,
  now = new Date(),
): DateRangeValidation {
  if (!rawFrom || !rawTo) return { valid: false, error: 'missing' }
  const from = resolveDateKey(rawFrom, now)
  const to = resolveDateKey(rawTo, now)
  if (!isValidDateString(from) || !isValidDateString(to)) {
    return { valid: false, error: 'invalidDate' }
  }
  if (from > to) return { valid: false, error: 'fromAfterTo' }
  return { valid: true, range: { from, to } }
}

export function parseDateRange(
  from: string | null,
  to: string | null,
  fallback: DateRange,
  now = new Date(),
  legacyPeriod?: string | null,
): DateRange {
  const parsed = from && to ? validateDateRange(from, to, now) : undefined
  if (parsed?.valid) return parsed.range
  if (legacyPeriod) {
    return periodRange(parsePeriod(legacyPeriod, '42d'), now)
  }
  return fallback
}
