import { describe, expect, it } from 'vitest'
import { weeksFrom } from '../../../../features/activities/calendar/calendarRange'
import { buildCalendarView } from '../../../../features/activities/calendar/calendarView'

const weeks = weeksFrom('2026-10-26', 6)
const row = (id: string, date: string, time: number, distance: number, tss: number | null) => ({
  id,
  date: new Date(date),
  time,
  distance,
  elevationGain: 100,
  tss,
})

describe('buildCalendarView', () => {
  const activities = [
    row('b', '2026-11-03T15:00:00', 3600, 30, 50),
    row('a', '2026-11-03T08:00:00', 1800, 10, null),
    row('c', '2026-11-10T08:00:00', 3600, 20, 40),
  ]
  const now = new Date(2026, 10, 26, 12)

  it('groups several activities of one day, earliest first', () => {
    const { byDay } = buildCalendarView(weeks, activities, [], now)
    expect(byDay.get('2026-11-03')?.map((item) => item.id)).toEqual(['a', 'b'])
  })

  it('sums the week and leaves out other weeks', () => {
    const { summaries } = buildCalendarView(weeks, activities, [], now)
    expect(summaries.get('2026-11-02')).toMatchObject({
      time: 5400,
      distance: 40,
      tss: 50,
      elevationGain: 200,
    })
    expect(summaries.get('2026-11-09')).toMatchObject({ time: 3600, distance: 20, tss: 40 })
  })

  it('computes fitness only from the given rows and not for future weeks', () => {
    const { summaries } = buildCalendarView(weeks, activities, [activities[0], activities[2]], now)
    expect(summaries.get('2026-11-02')?.fitness?.ctl).toBeGreaterThan(0)
    expect(summaries.get('2026-11-30')?.fitness).toBeNull()
    expect(summaries.get('2026-10-26')?.fitness).toBeNull()
  })

  it('has no fitness without any TSS', () => {
    const { summaries } = buildCalendarView(weeks, activities, [], now)
    expect(summaries.get('2026-11-02')?.fitness).toBeNull()
  })
})
