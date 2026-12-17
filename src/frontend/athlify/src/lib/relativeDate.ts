/** Units of a relative date expression: minute, hour, day, week, month and year. */
export const relativeDateUnits = ['m', 'h', 'd', 'w', 'M', 'y'] as const

export type RelativeDateUnit = (typeof relativeDateUnits)[number]

/** A parsed relative date expression such as `now-3d` or `now-1d/d`. */
export interface RelativeDate {
  /** Signed amount of `unit` added to now; 0 when the expression has no offset. */
  amount: number
  unit: RelativeDateUnit
  /** Unit the result is rounded down to the start of, when the expression has a `/unit` suffix. */
  round?: RelativeDateUnit
}

const RELATIVE_DATE = /^now(?:([+-])(\d+)([mhdwMy]))?(?:\/([mhdwMy]))?$/

export function parseRelativeDate(expression: string): RelativeDate | null {
  const match = RELATIVE_DATE.exec(expression.trim())
  if (!match) return null
  const [, sign, digits, unit, round] = match
  const amount = digits ? Number(digits) * (sign === '-' ? -1 : 1) : 0
  if (!Number.isSafeInteger(amount)) return null
  return {
    amount,
    unit: (unit as RelativeDateUnit | undefined) ?? 'd',
    round: round as RelativeDateUnit | undefined,
  }
}

export const isRelativeDate = (value: string): boolean => parseRelativeDate(value) !== null

function addMonths(date: Date, months: number): Date {
  const day = date.getDate()
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1)
  result.setHours(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds())
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()
  result.setDate(Math.min(day, lastDay))
  return result
}

function addOffset(now: Date, amount: number, unit: RelativeDateUnit): Date {
  const result = new Date(now)
  switch (unit) {
    case 'm':
      result.setTime(now.getTime() + amount * 60_000)
      return result
    case 'h':
      result.setTime(now.getTime() + amount * 3_600_000)
      return result
    case 'd':
      result.setDate(now.getDate() + amount)
      return result
    case 'w':
      result.setDate(now.getDate() + amount * 7)
      return result
    case 'M':
      return addMonths(now, amount)
    case 'y':
      return addMonths(now, amount * 12)
  }
}

function startOf(date: Date, unit: RelativeDateUnit): Date {
  const year = date.getFullYear()
  const month = date.getMonth()
  const day = date.getDate()
  switch (unit) {
    case 'm':
      return new Date(year, month, day, date.getHours(), date.getMinutes())
    case 'h':
      return new Date(year, month, day, date.getHours())
    case 'd':
      return new Date(year, month, day)
    case 'w':
      return new Date(year, month, day - ((date.getDay() + 6) % 7))
    case 'M':
      return new Date(year, month, 1)
    case 'y':
      return new Date(year, 0, 1)
  }
}

/** Resolves a relative date against `now` in the local time zone; the week starts on Monday. */
export function resolveRelativeDate(expression: string, now: Date): Date | null {
  const parsed = parseRelativeDate(expression)
  if (!parsed) return null
  const shifted = addOffset(now, parsed.amount, parsed.unit)
  return parsed.round ? startOf(shifted, parsed.round) : shifted
}
