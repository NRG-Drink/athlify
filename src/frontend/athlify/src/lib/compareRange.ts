import { dateFromKey, localDateKey, validateDateRange, type DateRange } from './period'

/** How the comparison range is chosen: derived from the main range, or entered freely. */
export const compareModes = ['lastYear', 'previous', 'custom'] as const

export type CompareMode = (typeof compareModes)[number]

/** The modes that derive the comparison range from the main range. */
export const comparePresets = ['lastYear', 'previous'] as const satisfies readonly CompareMode[]

export function parseCompareMode(raw: string | null): CompareMode | undefined {
  return compareModes.find((mode) => mode === raw)
}

function addDays(key: string, days: number): string {
  const date = dateFromKey(key)
  return localDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days))
}

export function shiftYears(key: string, years: number): string {
  const date = dateFromKey(key)
  const shifted = new Date(date.getFullYear() + years, date.getMonth(), date.getDate())
  if (shifted.getMonth() !== date.getMonth()) {
    return localDateKey(new Date(date.getFullYear() + years, date.getMonth() + 1, 0))
  }
  return localDateKey(shifted)
}

export function rangeDays(range: DateRange): number {
  const [fromYear, fromMonth, fromDay] = range.from.split('-').map(Number)
  const [toYear, toMonth, toDay] = range.to.split('-').map(Number)
  const msPerDay = 24 * 60 * 60 * 1000
  return (
    Math.round(
      (Date.UTC(toYear, toMonth - 1, toDay) - Date.UTC(fromYear, fromMonth - 1, fromDay)) /
        msPerDay,
    ) + 1
  )
}

export function sameRangeLastYear(range: DateRange): DateRange {
  return { from: shiftYears(range.from, -1), to: shiftYears(range.to, -1) }
}

export function previousRange(range: DateRange): DateRange {
  const to = addDays(range.from, -1)
  return { from: addDays(to, 1 - rangeDays(range)), to }
}

function yearEnding(to: string): DateRange {
  return { from: addDays(shiftYears(to, -1), 1), to }
}

export interface CompareRangeInput {
  mode: CompareMode
  main: DateRange
  /** The main range has no start ("all"), so it cannot be shifted. */
  mainUnbounded: boolean
  customFrom: string | null
  customTo: string | null
}

export interface ResolvedCompare {
  mode: CompareMode
  range: DateRange
}

export function resolveCompareRange({
  mode,
  main,
  mainUnbounded,
  customFrom,
  customTo,
}: CompareRangeInput): ResolvedCompare {
  if (!mainUnbounded && mode === 'lastYear') return { mode, range: sameRangeLastYear(main) }
  if (!mainUnbounded && mode === 'previous') return { mode, range: previousRange(main) }
  const custom = customFrom && customTo ? validateDateRange(customFrom, customTo) : undefined
  if (custom?.valid) return { mode: 'custom', range: custom.range }
  return {
    mode: 'custom',
    range: sameRangeLastYear(mainUnbounded ? yearEnding(main.to) : main),
  }
}
