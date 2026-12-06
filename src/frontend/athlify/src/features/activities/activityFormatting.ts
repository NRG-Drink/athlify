import { two } from '../../lib/dates'
import type { TFunction } from 'i18next'
import type { Formatter } from '../../i18n/useFormat'
import { asEnum, moods, winds, type Mood, type Wind } from './activityFilters'

/** Hours, minutes and seconds with a fixed width, so a column stays aligned: 2400 s is "0:40:00", 3909 s is "1:05:09". */
export function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours}:${two(minutes)}:${two(seconds % 60)}`
}

/** The unit is shown in the column header, so the cell holds the number only. */
export function formatOptionalNumber(
  format: Formatter,
  value: number | null | undefined,
  decimals: number,
) {
  return value == null ? '—' : format.number(value, decimals)
}

export function formatHeartRate(
  average: number | null | undefined,
  min: number | null | undefined,
  max: number | null | undefined,
) {
  if (average == null) return { text: '—' }
  const text = String(average)
  return min != null && max != null ? { text, title: `${min}–${max}` } : { text }
}

type EnumGroup = 'types' | 'moods' | 'winds'

/** Translated label of an enum value; an unknown (newer) value is shown as it is. */
export function enumLabel(t: TFunction, group: EnumGroup, value: string | number | null | undefined) {
  return value == null || value === '' ? '—' : t(`activities.${group}.${value}`, { defaultValue: String(value) })
}

/** Every value of an enum with its translated label, in the enum's order, for selects and checklists. */
export function enumOptions<T extends string>(
  t: TFunction,
  group: EnumGroup,
  values: readonly T[],
) {
  return values.map((value) => ({ id: value, label: enumLabel(t, group, value) }))
}

/** Emoji of each mood, in the form's choice and the table; they carry the value, not decoration. */
export const moodEmoji: Record<Mood, string> = {
  '1': '😫',
  '2': '🙁',
  '3': '😐',
  '4': '🙂',
  '5': '😄',
}

/** Emoji of each wind, in the form's choice and the table, rising with the wind's strength. */
export const windEmoji: Record<Wind, string> = {
  '1': '🌿',
  '2': '🍃',
  '3': '🌬️',
  '4': '💨',
  '5': '🌪️',
}

/** The effort scale in four groups, so a list shows a handful of emoji instead of ten values. */
const effortLevels = [
  { max: 3, key: 'easy', emoji: '😌' },
  { max: 6, key: 'moderate', emoji: '😅' },
  { max: 8, key: 'hard', emoji: '🥵' },
  { max: 10, key: 'max', emoji: '🔥' },
] as const

/** Group of an effort from 1 to 10 with its emoji and translated label; undefined when not set. */
export function effortLevel(t: TFunction, effort: number | null | undefined) {
  if (effort == null || effort < 1) return undefined
  const found = effortLevels.findIndex((candidate) => effort <= candidate.max)
  const index = found < 0 ? effortLevels.length - 1 : found
  const level = effortLevels[index]
  return { emoji: level.emoji, label: t(`activities.effortLevels.${level.key}`), index }
}

/** The emoji of a mood from the API; undefined for none or a value newer than this client. */
export const moodEmojiOf = (value: number | null | undefined) => {
  const mood = asEnum(moods, value == null ? null : String(value))
  return mood && moodEmoji[mood]
}

/** The emoji of a wind from the API; undefined for none or a value newer than this client. */
export const windEmojiOf = (value: number | null | undefined) => {
  const wind = asEnum(winds, value == null ? null : String(value))
  return wind && windEmoji[wind]
}
