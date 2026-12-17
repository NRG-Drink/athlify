import type { IconType } from 'react-icons'
import { LuCircleCheck, LuCircleHelp, LuClock3, LuGauge, LuTriangleAlert } from 'react-icons/lu'
import { dateFromKey, localDateKey } from '../../lib/period'
import type { MaintenanceCycle } from './garageTypes'

interface StatusStyle {
  /** Semantic color token with `fg` and `subtle` steps. */
  token: string
  icon: IconType
  /** Position in the list; the most urgent status comes first. */
  rank: number
}

const unknownStyle: StatusStyle = { token: 'maintenance.unknown', icon: LuCircleHelp, rank: 2 }

const statusStyles: Record<string, StatusStyle> = {
  DUE: { token: 'maintenance.due', icon: LuTriangleAlert, rank: 0 },
  DUE_SOON: { token: 'maintenance.dueSoon', icon: LuClock3, rank: 1 },
  UNKNOWN: unknownStyle,
  OK: { token: 'maintenance.ok', icon: LuCircleCheck, rank: 3 },
  INACTIVE: { token: 'maintenance.inactive', icon: LuGauge, rank: 4 },
}

export const statusStyle = (status: string) => statusStyles[status] ?? unknownStyle

export function equipmentStatus(cycles: readonly MaintenanceCycle[]) {
  const count = (status: string) => cycles.filter((cycle) => cycle.status === status).length
  for (const status of ['DUE', 'DUE_SOON', 'UNKNOWN', 'OK'] as const) {
    if (count(status) > 0) return { status, count: count(status) }
  }
  return null
}

/** The most urgent interval of an item and what is left of it, by distance or days. */
export interface NextMaintenance {
  status: string
  /** Kilometres left, rounded; negative when overdue. Null when the interval has no distance. */
  distanceLeft: number | null
  /** Days left; negative when overdue. Null when the interval has no days. */
  daysLeft: number | null
}

export function nextMaintenance(
  cycles: readonly Pick<
    MaintenanceCycle,
    'status' | 'intervalDistance' | 'intervalDays' | 'distanceSinceService' | 'daysSinceService'
  >[],
): NextMaintenance | null {
  const [cycle] = [...cycles]
    .filter((candidate) => candidate.status !== 'INACTIVE')
    .sort((a, b) => statusStyle(a.status).rank - statusStyle(b.status).rank)
  if (!cycle) return null
  return {
    status: cycle.status,
    distanceLeft:
      cycle.intervalDistance == null
        ? null
        : Math.round(cycle.intervalDistance - (cycle.distanceSinceService ?? 0)),
    daysLeft:
      cycle.intervalDays == null || cycle.daysSinceService == null
        ? null
        : cycle.intervalDays - cycle.daysSinceService,
  }
}

/** Where the limit line sits on the bar, in percent of the track. */
export const LIMIT_POSITION = 80

/** The place of one interval on the bar. */
export interface BarMarker {
  /** Percent of the track; twice the limit or more sits at the end. */
  position: number
  /** What is left up to the limit, or how far it is exceeded; never negative. */
  amount: number
  over: boolean
}

function barMarker(used: number, limit: number): BarMarker {
  const share = used / limit
  const position =
    share <= 1
      ? share * LIMIT_POSITION
      : LIMIT_POSITION + Math.min(share - 1, 1) * (100 - LIMIT_POSITION)
  return { position, amount: Math.abs(limit - used), over: used > limit }
}

type BarCycle = Pick<
  MaintenanceCycle,
  'status' | 'intervalDistance' | 'intervalDays' | 'distanceSinceService' | 'daysSinceService'
>

export function maintenanceBar(cycle: BarCycle) {
  const time =
    cycle.status !== 'INACTIVE' && cycle.intervalDays && cycle.daysSinceService != null
      ? barMarker(cycle.daysSinceService, cycle.intervalDays)
      : null
  const distance =
    cycle.intervalDistance && cycle.distanceSinceService != null
      ? barMarker(cycle.distanceSinceService, cycle.intervalDistance)
      : null
  return { time, distance, fill: Math.max(time?.position ?? 0, distance?.position ?? 0) }
}

export function maintenanceDates(
  cycle: Pick<MaintenanceCycle, 'lastServiceDate' | 'intervalDays'>,
  purchaseDate: string | null | undefined,
) {
  const start = cycle.lastServiceDate ?? purchaseDate ?? null
  return { start, due: start ? nextDueDate(start, cycle.intervalDays) : null }
}

export function nextDueDate(start: string, intervalDays: number | null | undefined) {
  if (!intervalDays) return null
  const date = dateFromKey(start)
  date.setDate(date.getDate() + intervalDays)
  return localDateKey(date)
}
