import { dateFromKey, localDateKey } from '../../../lib/period'

export const MONTH_PARAM = 'month'

export interface CalendarMonth {
  year: number
  /** 0 for January. */
  month: number
}

export interface CalendarDay {
  key: string
  date: Date
  inMonth: boolean
}

export interface CalendarWeek {
  /** The key of the week's Monday. */
  key: string
  days: CalendarDay[]
}

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/

export const currentMonth = (now: Date): CalendarMonth => ({
  year: now.getFullYear(),
  month: now.getMonth(),
})

/** Reads `YYYY-MM`; anything else falls back to the month of `now`. */
export function parseMonth(raw: string | null, now: Date): CalendarMonth {
  const match = raw ? MONTH_KEY.exec(raw) : null
  return match ? { year: Number(match[1]), month: Number(match[2]) - 1 } : currentMonth(now)
}

/** The key of the Monday of the week that contains the day. */
export function weekStartKey(date: Date): string {
  return localDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7)))
}

/** `count` whole weeks, Monday first, starting at the Monday `startKey`. */
export function weeksFrom(startKey: string, count: number): CalendarWeek[] {
  const start = dateFromKey(startKey)
  return Array.from({ length: count }, (_, week) => {
    const days = Array.from({ length: 7 }, (_, day): CalendarDay => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + week * 7 + day)
      return { key: localDateKey(date), date, inMonth: true }
    })
    return { key: days[0].key, days }
  })
}

/** The key of the Monday `weeks` weeks after (or before, when negative) the Monday `startKey`. */
export function shiftWeekKey(startKey: string, weeks: number): string {
  const start = dateFromKey(startKey)
  return localDateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + weeks * 7))
}

/** The number of whole weeks from the Monday `fromKey` to the Monday `toKey`. */
export function weeksBetween(fromKey: string, toKey: string): number {
  return Math.round((dateFromKey(toKey).getTime() - dateFromKey(fromKey).getTime()) / (7 * 86_400_000))
}

/** The Monday of the first week that belongs to the month: the week of its first Thursday. */
export function firstWeekOfMonth(year: number, month: number): string {
  const monday = weekStartKey(new Date(year, month, 1))
  const thursday = dateFromKey(shiftWeekKey(monday, 0))
  thursday.setDate(thursday.getDate() + 3)
  return thursday.getMonth() === month ? monday : shiftWeekKey(monday, 1)
}
