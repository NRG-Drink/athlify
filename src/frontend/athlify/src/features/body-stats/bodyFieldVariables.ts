import type { BodyMetricKey } from '../../lib/aggregate'

/** The `@include` variables of a body stats query: one switch per measurement. */
export function bodyFieldVariables(fields: readonly BodyMetricKey[]) {
  return {
    weight: fields.includes('weight'),
    bodyFat: fields.includes('bodyFatPercentage'),
    muscle: fields.includes('musclePercentage'),
    water: fields.includes('waterPercentage'),
    bone: fields.includes('boneMass'),
  }
}
