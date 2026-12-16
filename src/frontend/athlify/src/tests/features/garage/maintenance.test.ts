import { describe, expect, it } from 'vitest'
import { maintenanceBar, maintenanceDates } from '../../../features/garage/maintenance'

const cycle = {
  status: 'OK' as 'OK' | 'INACTIVE',
  intervalDistance: null as number | null,
  intervalDays: null as number | null,
  distanceSinceService: 0,
  daysSinceService: null as number | null,
}

describe('maintenanceBar', () => {
  it('places time only below the limit', () => {
    const bar = maintenanceBar({ ...cycle, intervalDays: 100, daysSinceService: 50 })

    expect(bar).toEqual({
      time: { position: 40, amount: 50, over: false },
      distance: null,
      fill: 40,
    })
  })

  it('places distance only above the limit, in the overdue zone', () => {
    const bar = maintenanceBar({ ...cycle, intervalDistance: 100, distanceSinceService: 150 })

    expect(bar).toEqual({
      time: null,
      distance: { position: 90, amount: 50, over: true },
      fill: 90,
    })
  })

  it('stops at the end from twice the limit and fills to the further marker', () => {
    const bar = maintenanceBar({
      ...cycle,
      intervalDistance: 100,
      distanceSinceService: 20,
      intervalDays: 10,
      daysSinceService: 45,
    })

    expect(bar.time).toEqual({ position: 100, amount: 35, over: true })
    expect(bar.distance).toEqual({ position: 16, amount: 80, over: false })
    expect(bar.fill).toBe(100)
  })

  it('shows no time marker for an inactive interval or an unknown number of days', () => {
    const inactive = { ...cycle, status: 'INACTIVE' as const, intervalDays: 10, daysSinceService: 45 }

    expect(maintenanceBar(inactive).time).toBeNull()
    expect(maintenanceBar({ ...cycle, intervalDays: 10 }).time).toBeNull()
  })
})

describe('maintenanceDates', () => {
  it('counts from the last service, else from the purchase', () => {
    const interval = { lastServiceDate: '2026-01-31', intervalDays: 30 }

    expect(maintenanceDates(interval, '2020-01-01')).toEqual({
      start: '2026-01-31',
      due: '2026-03-02',
    })
    expect(maintenanceDates({ ...interval, lastServiceDate: null }, '2026-01-01')).toEqual({
      start: '2026-01-01',
      due: '2026-01-31',
    })
  })

  it('has no due day without a start', () => {
    expect(maintenanceDates({ lastServiceDate: null, intervalDays: 30 }, null)).toEqual({
      start: null,
      due: null,
    })
  })
})
