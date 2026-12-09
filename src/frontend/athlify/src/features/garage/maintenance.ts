import type { IconType } from 'react-icons'
import { LuCircleCheck, LuCircleHelp, LuClock3, LuGauge, LuTriangleAlert } from 'react-icons/lu'
import { equipmentLabel } from '../../lib/equipment'
import type { EquipmentItem, MaintenanceCycle } from './garageTypes'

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

export interface MaintenanceEntry {
  cycle: MaintenanceCycle
  equipment: string
}

export function maintenanceEntries(equipment: readonly EquipmentItem[]): MaintenanceEntry[] {
  return equipment
    .flatMap((item) =>
      item.maintenanceCycles.map((cycle) => ({ cycle, equipment: equipmentLabel(item) })),
    )
    .sort((a, b) => statusStyle(a.cycle.status).rank - statusStyle(b.cycle.status).rank)
}

export const needsAttention = ({ cycle }: MaintenanceEntry) =>
  cycle.status !== 'OK' && cycle.status !== 'INACTIVE'

/** The share of the interval used up, by distance or days, whichever is further; null if unknown. */
export function usedShare(cycle: MaintenanceCycle): number | null {
  const shares = [
    cycle.intervalDistance && cycle.distanceSinceService != null
      ? cycle.distanceSinceService / cycle.intervalDistance
      : null,
    cycle.intervalDays && cycle.daysSinceService != null
      ? cycle.daysSinceService / cycle.intervalDays
      : null,
  ].filter((share) => share !== null)
  return shares.length === 0 ? null : Math.max(...shares)
}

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
