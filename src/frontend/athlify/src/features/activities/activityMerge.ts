import type { ActivityRow } from './ActivitiesGridTypes'

/** The URL parameter that holds the id of the merged activity whose originals are open. */
export const MERGE_PARAM = 'merge'

/** The fields of an activity that a merge reads. */
export type MergeSource = Pick<
  ActivityRow,
  | 'id'
  | 'date'
  | 'type'
  | 'name'
  | 'description'
  | 'time'
  | 'elapsedTime'
  | 'distance'
  | 'elevationGain'
  | 'tss'
  | 'heartRateMin'
  | 'heartRateMax'
  | 'heartRateAverage'
  | 'bike'
>

/** The reasons the activities do not look like one ride: different day, type or bicycle. */
export function mergeMismatches(activities: readonly MergeSource[]) {
  const differs = (key: (row: MergeSource) => string) => new Set(activities.map(key)).size > 1
  return {
    day: differs((row) => row.date.slice(0, 10)),
    type: differs((row) => row.type?.id ?? ''),
    bike: differs((row) => row.bike?.id ?? ''),
  }
}

type Optional = number | null | undefined

const isPresent = (value: Optional): value is number => typeof value === 'number'

const sumOrNull = (values: readonly Optional[]) => {
  const present = values.filter(isPresent)
  return present.length === 0 ? null : present.reduce((sum, value) => sum + value, 0)
}

const extreme = (values: readonly Optional[], pick: (...numbers: number[]) => number) => {
  const present = values.filter(isPresent)
  return present.length === 0 ? null : pick(...present)
}

/**
 * The merged activity as the server will create it: the start, name, description, type and bicycle of the
 * first original, the sums of time, distance, elevation gain and TSS, the heart rate extremes and the
 * average weighted by time. The elapsed time reaches from the first start to the last end and is at
 * least the summed time.
 */
export function previewMerge(originals: readonly MergeSource[]) {
  const ordered = [...originals].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  )
  const first = ordered[0]
  const measured = originals.filter((row) => isPresent(row.heartRateAverage) && row.time > 0)
  const seconds = measured.reduce((sum, row) => sum + row.time, 0)
  const heartRateAverage =
    seconds === 0
      ? null
      : Math.round(
          measured.reduce((sum, row) => sum + (row.heartRateAverage ?? 0) * row.time, 0) / seconds,
        )
  const time = originals.reduce((sum, row) => sum + row.time, 0)
  const end = Math.max(
    ...originals.map((row) => Date.parse(row.date) + (row.elapsedTime ?? row.time) * 1000),
  )
  return {
    date: first.date,
    type: first.type,
    name: first.name,
    description: first.description,
    bike: first.bike,
    time,
    elapsedTime: Math.max(Math.round((end - Date.parse(first.date)) / 1000), time),
    distance: originals.reduce((sum, row) => sum + row.distance, 0),
    elevationGain: sumOrNull(originals.map((row) => row.elevationGain)),
    tss: sumOrNull(originals.map((row) => row.tss)),
    heartRateMin: extreme(
      originals.map((row) => row.heartRateMin),
      Math.min,
    ),
    heartRateMax: extreme(
      originals.map((row) => row.heartRateMax),
      Math.max,
    ),
    heartRateAverage,
  }
}
