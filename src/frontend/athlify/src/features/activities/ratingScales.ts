import type { TFunction } from 'i18next'

/** The ratings of an activity, named like their field in the API. */
export type RatingKey = 'effort' | 'mood' | 'wind'

/** A whole-number scale; the text of a step is `activities.ratings.<key>.<step>`. */
export interface RatingScale {
  key: RatingKey
  /** Lowest step; the backend validates the same range and stays authoritative. */
  min: number
  /** Highest step. */
  max: number
  /** One emoji per step, from `min` to `max`. */
  emojis: readonly string[]
  /** Names the steps had before they became numbers; old URLs and saved views may hold them. */
  legacyNames?: Readonly<Record<string, number>>
}

/** The only definition of the three scales; table, filters, editors and forms read it. */
export const ratingScales: Record<RatingKey, RatingScale> = {
  effort: {
    key: 'effort',
    min: 1,
    max: 10,
    emojis: ['😴', '😌', '🙂', '😊', '😐', '😅', '🥵', '😣', '🤯', '🔥'],
  },
  mood: {
    key: 'mood',
    min: 1,
    max: 5,
    emojis: ['😫', '🙁', '😐', '🙂', '😄'],
    legacyNames: { VERY_BAD: 1, BAD: 2, NEUTRAL: 3, GOOD: 4, VERY_GOOD: 5 },
  },
  wind: {
    key: 'wind',
    min: 1,
    max: 5,
    emojis: ['🌿', '🍃', '🌬️', '💨', '🌪️'],
    legacyNames: { CALM: 1, LIGHT: 2, MODERATE: 3, STRONG: 4, STORMY: 5 },
  },
}

/** Colours from the lowest to the highest step; the number and the emoji carry the value. */
const RATING_PALETTES = ['blue', 'teal', 'yellow', 'orange', 'red'] as const

export function ratingValues({ min, max }: RatingScale) {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index)
}

export function isRating({ min, max }: RatingScale, value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

export function parseRating(scale: RatingScale, raw: unknown): number | undefined {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined
  const legacy = scale.legacyNames
  const value = legacy && Object.hasOwn(legacy, raw) ? legacy[raw] : Number(raw)
  return isRating(scale, value) ? value : undefined
}

export function ratingEmoji(scale: RatingScale, value: number) {
  return scale.emojis[value - scale.min]
}

export function ratingLabel(t: TFunction, scale: RatingScale, value: number) {
  return t(`activities.ratings.${scale.key}.${value}`, { defaultValue: String(value) })
}

export function ratingPalette({ min, max }: RatingScale, value: number) {
  return RATING_PALETTES[Math.round(((value - min) / (max - min)) * (RATING_PALETTES.length - 1))]
}

export function ratingOptions(t: TFunction, scale: RatingScale) {
  return ratingValues(scale).map((value) => ({
    id: String(value),
    label: `${value} ${ratingEmoji(scale, value)} ${ratingLabel(t, scale, value)}`,
  }))
}

export function ratingControl(t: TFunction, scale: RatingScale) {
  return {
    label: t(`activities.columns.${scale.key}`),
    min: scale.min,
    max: scale.max,
    describe: (value: number) => ratingLabel(t, scale, value),
    emojiOf: (value: number) => ratingEmoji(scale, value),
    colorPaletteOf: (value: number) => ratingPalette(scale, value),
    emptyText: t('activities.notSet'),
  }
}
