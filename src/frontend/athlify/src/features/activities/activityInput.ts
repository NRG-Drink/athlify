import type { TFunction } from 'i18next'
import { formatDateTime, parseDateTime } from '../../lib/dates'
import { parseDecimal, numberText } from '../../lib/formValues'
import {
  activityTypes,
  asEnum,
  moods,
  winds,
  type ActivityType,
  type Mood,
  type Wind,
} from './activityFilters'
import { formatDuration } from './activityFormatting'
import type { useActivityMutationsCreateMutation } from './__generated__/useActivityMutationsCreateMutation.graphql'

/** Editable activity values; empty strings stand for "not set". */
export interface ActivityInputValues {
  /** `DD.MM.YYYY, HH:MM`, local time. */
  date: string
  type: ActivityType
  /** `h:mm`, or whole or decimal hours with `.` or `,` (`3` is 3:00, `1.5` is 1:30). */
  duration: string
  /**
   * The stored duration in seconds of the activity the form started from, `null` for a new one.
   * Imported rides have seconds the form does not show; they are kept while the minutes are unchanged.
   */
  time: number | null
  /** Like `duration`; empty for "same as the duration". */
  elapsedDuration: string
  /** The stored elapsed time in seconds, kept like `time`; `null` when not recorded. */
  elapsedTime: number | null
  distance: string
  elevationGain: string
  /** Empty for "no bicycle". */
  bikeId: string
  name: string
  description: string
  heartRateMin: string
  heartRateAverage: string
  heartRateMax: string
  /** Empty or `1` to `10`. */
  effort: string
  mood: Mood | ''
  wind: Wind | ''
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
  type: string
  time: number
  elapsedTime: number | null | undefined
  distance: number
  elevationGain?: number | null
  name?: string | null
  description?: string | null
  heartRateMin?: number | null
  heartRateMax?: number | null
  heartRateAverage?: number | null
  mood?: string | null
  effort?: number | null
  wind?: string | null
  bike?: { id: string } | null
  gadgets: readonly { id: string }[]
  tags: readonly { id: string }[]
}

const MAX_NAME_LENGTH = 150
const MAX_DESCRIPTION_LENGTH = 2000
const MIN_HEART_RATE = 20
const MAX_HEART_RATE = 250
const MIN_EFFORT = 1
const MAX_EFFORT = 10
/** The largest duration in seconds; the API stores it as a 32-bit integer. */
export const MAX_DURATION_SECONDS = 2_147_483_647

const DAY_MS = 24 * 60 * 60 * 1000

const CLOCK_DURATION = /^(\d+):(\d{2})$/
const DECIMAL_DURATION = /^(\d+)(?:[.,](\d+))?$/

/**
 * Seconds from `h:mm` or from whole or decimal hours (`3` is 3:00; `1.5` and `1,5` are 1:30, rounded
 * to whole minutes);
 * `null` when the text is not a duration. Any number of hour digits is read, so the result can
 * exceed `MAX_DURATION_SECONDS` or be `Infinity`.
 */
export function parseDuration(raw: string): number | null {
  const text = raw.trim()
  const clock = CLOCK_DURATION.exec(text)
  if (clock) {
    const [hours, minutes] = clock.slice(1).map(Number)
    return minutes < 60 ? hours * 3600 + minutes * 60 : null
  }
  const decimal = DECIMAL_DURATION.exec(text)
  if (!decimal) return null
  const hours = Number(`${decimal[1]}.${decimal[2] ?? 0}`)
  return Math.round(hours * 60) * 60
}

/** Minimal values for a new activity; callers set its type and valid duration and distance. */
export function newActivityValues(
  defaults: { type?: string | null; bikeId?: string | null },
  now = new Date(),
): ActivityInputValues {
  return {
    date: formatDateTime(now),
    type: asEnum(activityTypes, defaults.type) ?? 'ROAD',
    duration: '',
    time: null,
    elapsedDuration: '',
    elapsedTime: null,
    distance: '',
    elevationGain: '',
    bikeId: defaults.bikeId ?? '',
    name: '',
    description: '',
    heartRateMin: '',
    heartRateAverage: '',
    heartRateMax: '',
    effort: '',
    mood: '',
    wind: '',
    gadgetIds: [],
    tagIds: [],
  }
}

/** The values of an existing activity. */
export function activityToValues(activity: ActivityInputSource): ActivityInputValues {
  return {
    date: formatDateTime(new Date(activity.date)),
    type: asEnum(activityTypes, activity.type) ?? 'ROAD',
    duration: formatDuration(activity.time),
    time: activity.time,
    elapsedDuration: activity.elapsedTime == null ? '' : formatDuration(activity.elapsedTime),
    elapsedTime: activity.elapsedTime ?? null,
    distance: String(activity.distance),
    elevationGain: numberText(activity.elevationGain),
    bikeId: activity.bike?.id ?? '',
    name: activity.name ?? '',
    description: activity.description ?? '',
    heartRateMin: numberText(activity.heartRateMin),
    heartRateAverage: numberText(activity.heartRateAverage),
    heartRateMax: numberText(activity.heartRateMax),
    effort: numberText(activity.effort),
    mood: asEnum(moods, activity.mood) ?? '',
    wind: asEnum(winds, activity.wind) ?? '',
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

  if (values.effort !== '') {
    const effort = parseInteger(values.effort)
    if (effort === undefined || Number.isNaN(effort) || effort < MIN_EFFORT || effort > MAX_EFFORT)
      errors.effort = t('activities.form.errors.effortRange')
  }

  if (values.name.length > MAX_NAME_LENGTH)
    errors.name = t('activities.form.errors.nameLength', { max: MAX_NAME_LENGTH })

  if (values.description.length > MAX_DESCRIPTION_LENGTH)
    errors.description = t('activities.form.errors.descriptionLength', {
      max: MAX_DESCRIPTION_LENGTH,
    })

  return errors
}

function keepingStoredSeconds(raw: string, stored: number | null): number {
  const entered = parseDuration(raw) ?? 0
  return stored !== null && entered === stored - (stored % 60) ? stored : entered
}

function seconds(values: ActivityInputValues): number {
  return keepingStoredSeconds(values.duration, values.time)
}

function elapsedSeconds(values: ActivityInputValues): number | null {
  if (values.elapsedDuration.trim() === '') return null
  const elapsed = keepingStoredSeconds(values.elapsedDuration, values.elapsedTime)
  const time = seconds(values)
  const sameMinuteAsTime = elapsed < time && elapsed >= time - (time % 60)
  return sameMinuteAsTime ? time : elapsed
}

const optionalNumber = (raw: string) => (raw.trim() === '' ? null : parseDecimal(raw))

/** Mutation input; empty optional fields become null. Call only with values that passed `validate`. */
export function toInput(values: ActivityInputValues): ActivityMutationInput {
  return {
    date: (parseDateTime(values.date) ?? new Date(NaN)).toISOString(),
    type: values.type,
    time: seconds(values),
    elapsedTime: elapsedSeconds(values),
    distance: parseDecimal(values.distance),
    elevationGain: optionalNumber(values.elevationGain),
    name: values.name.trim() || null,
    description: values.description.trim() || null,
    heartRateMin: optionalNumber(values.heartRateMin),
    heartRateMax: optionalNumber(values.heartRateMax),
    heartRateAverage: optionalNumber(values.heartRateAverage),
    mood: values.mood || null,
    effort: optionalNumber(values.effort),
    wind: values.wind || null,
    bikeId: values.bikeId || null,
    gadgetIds: values.gadgetIds,
    tagIds: values.tagIds,
  }
}
