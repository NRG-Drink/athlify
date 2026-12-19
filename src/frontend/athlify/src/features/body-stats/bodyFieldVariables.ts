import { bodyMetricKeys, type BodyMetricKey } from '../../lib/aggregate'

/** The short name of each measurement: its `@include` variable and its table column. */
export const bodyFieldAliases = {
  weight: 'weight',
  bodyFatPercentage: 'bodyFat',
  musclePercentage: 'muscle',
  waterPercentage: 'water',
  boneMass: 'bone',
} as const satisfies Record<BodyMetricKey, string>

type BodyFieldAlias = (typeof bodyFieldAliases)[BodyMetricKey]

/** The `@include` variables of a body stats query: one switch per measurement. */
export function bodyFieldVariables(fields: readonly BodyMetricKey[]) {
  return Object.fromEntries(
    bodyMetricKeys.map((key) => [bodyFieldAliases[key], fields.includes(key)]),
  ) as Record<BodyFieldAlias, boolean>
}
