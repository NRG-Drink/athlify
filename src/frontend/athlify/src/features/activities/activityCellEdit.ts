import type { TFunction } from 'i18next'
import { activityToValues, toInput, validate, type ActivityMutationInput } from './activityInput'
import type { ActivityInputSource } from './activityInput'
import { gadgetIdsAfterBikeChange, type MountableGadget } from './mountedGadgets'

export type ActivityCellEditResult =
  | { input: ActivityMutationInput }
  | { error: string }

const text = (value: unknown) => (value == null ? '' : String(value))

/** What the bicycle column needs to pre-fill the gadgets mounted on the new bicycle. */
export interface BikeCellContext {
  previousValue?: unknown
  mountable: readonly MountableGadget[]
}

/** Whether the input would save the activity as it already is. */
export const savesNothingNew = (row: ActivityInputSource, input: ActivityMutationInput) =>
  JSON.stringify(toInput(activityToValues(row))) === JSON.stringify(input)

export function activityInputFromCellChange(
  row: ActivityInputSource,
  column: string,
  value: unknown,
  t: TFunction,
  bikeContext?: BikeCellContext,
): ActivityCellEditResult | null {
  const values = activityToValues(row)
  const nextText = text(value)

  switch (column) {
    case 'date':
      values.date = nextText
      break
    case 'type':
      values.typeId = nextText
      break
    case 'name':
      values.name = nextText
      break
    case 'description':
      values.description = nextText
      break
    case 'time':
      values.duration = nextText
      break
    case 'elapsedTime':
      values.elapsedDuration = nextText
      break
    case 'distance':
      values.distance = nextText
      break
    case 'elevationGain':
      values.elevationGain = nextText
      break
    case 'tss':
      values.tss = nextText
      break
    case 'heartRate':
      values.heartRateAverage = nextText
      break
    case 'heartRateMin':
      values.heartRateMin = nextText
      break
    case 'heartRateMax':
      values.heartRateMax = nextText
      break
    case 'effort':
    case 'mood':
    case 'wind':
      values[column] = nextText === '' ? null : Number(nextText)
      break
    case 'bike':
      if (bikeContext) {
        values.gadgetIds = gadgetIdsAfterBikeChange({
          previousBikeId: text(bikeContext.previousValue),
          nextBikeId: nextText,
          gadgetIds: values.gadgetIds,
          gadgets: bikeContext.mountable,
          activityDate: new Date(row.date),
        })
      }
      values.bikeId = nextText
      break
    case 'gadgets':
      if (!Array.isArray(value)) return null
      values.gadgetIds = value.filter((id): id is string => typeof id === 'string')
      break
    case 'tags':
      if (!Array.isArray(value)) return null
      values.tagIds = value.filter((id): id is string => typeof id === 'string')
      break
    default:
      return null
  }

  const validationError = Object.values(validate(values, t))[0]
  return validationError ? { error: validationError } : { input: toInput(values) }
}
