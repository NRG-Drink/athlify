import type { TFunction } from 'i18next'
import { formatDateTime, parseDateTime } from '../../lib/dates'
import { parseDecimal, numberText } from '../../lib/formValues'
import { formatDuration } from './activityFormatting'
import { isRating, ratingScales, type RatingKey } from './ratingScales'
import type { useActivityMutationsCreateMutation } from './__generated__/useActivityMutationsCreateMutation.graphql'

/** Editable activity values; empty strings stand for "not set". */
export interface ActivityInputValues {
  /** `DD.MM.YYYY, HH:MM`, local time. */
  date: string
  /** Empty for "no type". */
  typeId: string
  /** `h:mm`, or whole or decimal hours with `.` or `,` (`3` is 3:00, `1.5` is 1:30). */
  duration: string
  /** Like `duration`; empty for "same as the duration". */
  elapsedDuration: string
  distance: string
  elevationGain: string
  tss: string
  /** Empty for "no bicycle". */
  bikeId: string
  name: string
  description: string
  heartRateMin: string
  heartRateAverage: string
  heartRateMax: string
  /** A step of its scale in `ratingScales`; null for not set, like `mood` and `wind`. */
  effort: number | null
  mood: number | null
  wind: number | null
  gadgetIds: string[]
  tagIds: string[]
}

export type ActivityInputErrors = Partial<Record<keyof ActivityInputValues, string>>

const heartRateFields = ['heartRateMin', 'heartRateAverage', 'heartRateMax'] as const

/** Mutation input for creating or updating an activity, as the schema defines it. */
export type ActivityMutationInput = useActivityMutationsCreateMutation['variables']['input']

/** What the form reads from an existing activity. */
export interface ActivityInputSource {
  date: string
  type?: { id: string } | null
  time: number
  elapsedTime: number | null | undefined
  distance: number
  elevationGain?: number | null
  /** Required, because saving an activity without it would clear the stored value. */
  tss: number | null | undefined
  name?: string | null
  description?: string | null
  heartRateMin?: number | null
  heartRateMax?: number | null
  heartRateAverage?: number | null
  mood?: number | null
  effort?: number | null
  wind?: number | null
  bike?: { id: string } | null
  gadgets: readonly { id: string }[]
  tags: readonly { id: string }[]
}

const MAX_NAME_LENGTH = 150
const MAX_DESCRIPTION_LENGTH = 2000
const MIN_HEART_RATE = 20
const MAX_HEART_RATE = 250
const MAX_TSS = 10_000
/** The largest duration in seconds; the API stores it as a 32-bit integer. */
export const MAX_DURATION_SECONDS = 2_147_483_647

const DAY_MS = 24 * 60 * 60 * 1000

const CLOCK_DURATION = /^(\d+):(\d{2})(?::(\d{2}))?$/
const DECIMAL_DURATION = /^(\d+)(?:[.,](\d+))?$/

/**
 * Seconds from `h:mm:ss`, `h:mm` (no seconds) or whole or decimal hours (`3` is 3:00:00; `1.5` and
 * `1,5` are 1:30:00, rounded to the second);
 * `null` when the text is not a duration. Any number of hour digits is read, so the result can
 * exceed `MAX_DURATION_SECONDS` or be `Infinity`.
 */
export function parseDuration(raw: string): number | null {
  const text = raw.trim()
  const clock = CLOCK_DURATION.exec(text)
  if (clock) {
    const [hours, minutes, seconds] = [clock[1], clock[2], clock[3] ?? '0'].map(Number)
    return minutes < 60 && seconds < 60 ? hours * 3600 + minutes * 60 + seconds : null
  }
  const decimal = DECIMAL_DURATION.exec(text)
  if (!decimal) return null
  const hours = Number(`${decimal[1]}.${decimal[2] ?? 0}`)
  return Math.round(hours * 3600)
}

/** Minimal values for a new activity; callers set its type and valid duration and distance. */
export function newActivityValues(
  defaults: { typeId?: string | null; bikeId?: string | null },
  now = new Date(),
): ActivityInputValues {
  return {
    date: formatDateTime(now),
    typeId: defaults.typeId ?? '',
    duration: '',
    elapsedDuration: '',
    distance: '',
    elevationGain: '',
    tss: '',
    bikeId: defaults.bikeId ?? '',
    name: '',
    description: '',
    heartRateMin: '',
    heartRateAverage: '',
    heartRateMax: '',
    effort: null,
    mood: null,
    wind: null,
    gadgetIds: [],
    tagIds: [],
  }
}

/** The values of an existing activity. */
export function activityToValues(activity: ActivityInputSource): ActivityInputValues {
  return {
    date: formatDateTime(new Date(activity.date)),
    typeId: activity.type?.id ?? '',
    duration: formatDuration(activity.time),
    elapsedDuration: activity.elapsedTime == null ? '' : formatDuration(activity.elapsedTime),
    distance: String(activity.distance),
    elevationGain: numberText(activity.elevationGain),
    tss: numberText(activity.tss),
    bikeId: activity.bike?.id ?? '',
    name: activity.name ?? '',
    description: activity.description ?? '',
    heartRateMin: numberText(activity.heartRateMin),
    heartRateAverage: numberText(activity.heartRateAverage),
    heartRateMax: numberText(activity.heartRateMax),
    effort: activity.effort ?? null,
    mood: activity.mood ?? null,
    wind: activity.wind ?? null,
    gadgetIds: activity.gadgets.map((gadget) => gadget.id),
    tagIds: activity.tags.map((tag) => tag.id),
  }
}

/** Whole number, `undefined` when empty, `NaN` when the text is not a whole number. */
function parseInteger(raw: string): number | undefined {
  if (raw.trim() === '') return undefined
  const value = parseDecimal(raw)
  return Number.isInteger(value) ? value : NaN
}

/** Mirrors the backend's `ActivityValidation`; the server stays authoritative. */
export function validate(
  values: ActivityInputValues,
  t: TFunction,
  now = new Date(),
): ActivityInputErrors {
  const errors: ActivityInputErrors = {}

  const date = parseDateTime(values.date)
  if (values.date.trim() === '') errors.date = t('form.errors.required')
  else if (!date) errors.date = t('form.errors.dateTime')
  else if (date.getTime() > now.getTime() + DAY_MS)
    errors.date = t('activities.form.errors.futureDate')

  const durationError = (raw: string) => {
    const entered = parseDuration(raw)
    if (entered === null) return t('activities.form.errors.duration')
    if (entered <= 0) return t('form.errors.positive')
    if (!(entered <= MAX_DURATION_SECONDS))
      return t('activities.form.errors.durationRange', {
        max: formatDuration(MAX_DURATION_SECONDS),
      })
    return undefined
  }

  const durationProblem =
    values.duration.trim() === '' ? t('form.errors.required') : durationError(values.duration)
  if (durationProblem) errors.duration = durationProblem

  if (values.elapsedDuration.trim() !== '') {
    const elapsed = durationError(values.elapsedDuration)
    if (elapsed) errors.elapsedDuration = elapsed
    else if (!errors.duration && elapsedSeconds(values)! < seconds(values))
      errors.elapsedDuration = t('activities.form.errors.elapsedShorter')
  }

  const distance = parseDecimal(values.distance)
  if (values.distance.trim() === '') errors.distance = t('form.errors.required')
  else if (!Number.isFinite(distance)) errors.distance = t('form.errors.number')
  else if (distance < 0) errors.distance = t('form.errors.nonNegative')

  if (values.elevationGain.trim() !== '') {
    const elevation = parseDecimal(values.elevationGain)
    if (!Number.isFinite(elevation)) errors.elevationGain = t('form.errors.number')
    else if (elevation < 0) errors.elevationGain = t('form.errors.nonNegative')
  }

  if (values.tss.trim() !== '') {
    const tss = parseDecimal(values.tss)
    if (!Number.isFinite(tss)) errors.tss = t('form.errors.number')
    else if (tss < 0) errors.tss = t('form.errors.nonNegative')
    else if (tss > MAX_TSS) errors.tss = t('activities.form.errors.tssRange', { max: MAX_TSS })
  }

  const heartRates = {
    heartRateMin: parseInteger(values.heartRateMin),
    heartRateAverage: parseInteger(values.heartRateAverage),
    heartRateMax: parseInteger(values.heartRateMax),
  }
  for (const field of heartRateFields) {
    const value = heartRates[field]
    if (value === undefined) continue
    if (Number.isNaN(value)) errors[field] = t('form.errors.integer')
    else if (value < MIN_HEART_RATE || value > MAX_HEART_RATE)
      errors[field] = t('activities.form.errors.heartRateRange')
  }
  const { heartRateMin: min, heartRateAverage: average, heartRateMax: max } = heartRates
  const valid = (value: number | undefined): value is number =>
    value !== undefined && !Number.isNaN(value)
  if (!errors.heartRateMin && !errors.heartRateMax && valid(min) && valid(max) && min > max)
    errors.heartRateMax = t('activities.form.errors.heartRateOrder')
  if (
    !errors.heartRateAverage &&
    valid(average) &&
    ((valid(min) && average < min) || (valid(max) && average > max))
  )
    errors.heartRateAverage = t('activities.form.errors.heartRateOrder')

  for (const scale of Object.values(ratingScales)) {
    const value = values[scale.key]
    if (value !== null && !isRating(scale, value)) errors[scale.key] = ratingError(t, scale.key)
  }

  if (values.name.length > MAX_NAME_LENGTH)
    errors.name = t('activities.form.errors.nameLength', { max: MAX_NAME_LENGTH })

  if (values.description.length > MAX_DESCRIPTION_LENGTH)
    errors.description = t('activities.form.errors.descriptionLength', {
      max: MAX_DESCRIPTION_LENGTH,
    })

  return errors
}

function ratingError(t: TFunction, key: RatingKey) {
  const { min, max } = ratingScales[key]
  return t('activities.form.errors.ratingRange', {
    scale: t(`activities.columns.${key}`),
    min,
    max,
  })
}

function seconds(values: ActivityInputValues): number {
  return parseDuration(values.duration) ?? 0
}

function elapsedSeconds(values: ActivityInputValues): number | null {
  if (values.elapsedDuration.trim() === '') return null
  return parseDuration(values.elapsedDuration) ?? 0
}

const optionalNumber = (raw: string) => (raw.trim() === '' ? null : parseDecimal(raw))

/** Mutation input; empty optional fields become null. Call only with values that passed `validate`. */
export function toInput(values: ActivityInputValues): ActivityMutationInput {
  return {
    date: (parseDateTime(values.date) ?? new Date(NaN)).toISOString(),
    typeId: values.typeId || null,
    time: seconds(values),
    elapsedTime: elapsedSeconds(values),
    distance: parseDecimal(values.distance),
    elevationGain: optionalNumber(values.elevationGain),
    tss: optionalNumber(values.tss),
    name: values.name.trim() || null,
    description: values.description.trim() || null,
    heartRateMin: optionalNumber(values.heartRateMin),
    heartRateMax: optionalNumber(values.heartRateMax),
    heartRateAverage: optionalNumber(values.heartRateAverage),
    mood: values.mood,
    effort: values.effort,
    wind: values.wind,
    bikeId: values.bikeId || null,
    gadgetIds: values.gadgetIds,
    tagIds: values.tagIds,
  }
}
