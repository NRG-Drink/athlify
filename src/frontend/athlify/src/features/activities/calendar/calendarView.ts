import type { ActivityRow } from '../../../lib/aggregate'
import { computeFitness } from '../../../lib/fitness'
import { dateFromKey, localDateKey } from '../../../lib/period'
import type { CalendarWeek } from './calendarRange'

export interface CalendarActivity extends ActivityRow {
  id: string
}

export interface WeekSummary {
  time: number
  distance: number
  tss: number
  elevationGain: number
  /** The fitness values at the end of the week, or at today for the current week; null without a TSS before. */
  fitness: { ctl: number; atl: number; tsb: number } | null
}

export interface CalendarView {
  byDay: Map<string, CalendarActivity[]>
  summaries: Map<string, WeekSummary>
}

/**
 * Groups the activities by day and sums each week. `fitnessRows` holds the filtered activities
 * with a TSS, including the warm-up days before the calendar, so the values match the filters.
 */
export function buildCalendarView(
  weeks: readonly CalendarWeek[],
  activities: readonly CalendarActivity[],
  fitnessRows: readonly ActivityRow[],
  now: Date,
): CalendarView {
  const byDay = new Map<string, CalendarActivity[]>()
  for (const activity of activities) {
    const key = localDateKey(activity.date)
    byDay.set(key, [...(byDay.get(key) ?? []), activity])
  }
  for (const list of byDay.values()) list.sort((a, b) => a.date.getTime() - b.date.getTime())

  const today = localDateKey(now)
  const lastKey = weeks[weeks.length - 1].days[6].key
  const fitnessByDay = new Map(
    computeFitness(fitnessRows, dateFromKey(lastKey < today ? lastKey : today)).map((day) => [
      day.key,
      day,
    ]),
  )

  const summaries = new Map<string, WeekSummary>()
  for (const week of weeks) {
    const summary: WeekSummary = { time: 0, distance: 0, tss: 0, elevationGain: 0, fitness: null }
    for (const day of week.days) {
      for (const activity of byDay.get(day.key) ?? []) {
        summary.time += activity.time
        summary.distance += activity.distance
        summary.tss += activity.tss ?? 0
        summary.elevationGain += activity.elevationGain ?? 0
      }
    }
    const sunday = week.days[6].key
    if (week.key <= today) {
      const day = fitnessByDay.get(sunday < today ? sunday : today)
      if (day) summary.fitness = { ctl: day.ctl, atl: day.atl, tsb: day.tsb }
    }
    summaries.set(week.key, summary)
  }
  return { byDay, summaries }
}
