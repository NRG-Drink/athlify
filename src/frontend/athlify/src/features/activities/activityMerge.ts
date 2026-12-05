import type { ActivityRow } from './ActivitiesGridTypes'

/** The reasons the activities do not look like one ride: different day, type or bicycle. */
/** The URL parameter that holds the id of the merged activity whose originals are open. */
export const MERGE_PARAM = 'merge'

export function mergeMismatches(activities: readonly ActivityRow[]) {
  const differs = (key: (row: ActivityRow) => string) => new Set(activities.map(key)).size > 1
  return {
    day: differs((row) => row.date.slice(0, 10)),
    type: differs((row) => row.type),
    vehicle: differs((row) => row.vehicle?.id ?? ''),
  }
}
