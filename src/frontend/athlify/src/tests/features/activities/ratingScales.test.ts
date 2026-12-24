import i18n from 'i18next'
import { describe, expect, it } from 'vitest'
import {
  parseRating,
  ratingOptions,
  ratingPalette,
  ratingScales,
  ratingValues,
} from '../../../features/activities/ratingScales'
import de from '../../../i18n/locales/de.json'
import en from '../../../i18n/locales/en.json'

const { effort, mood, wind } = ratingScales

describe('rating scales', () => {
  it.each([effort, mood, wind])(
    'has an emoji and a German and English text for every $key step',
    (scale) => {
      const steps = ratingValues(scale).map(String)

      expect(scale.emojis).toHaveLength(steps.length)
      expect(new Set(scale.emojis).size).toBe(steps.length)
      expect(Object.keys(de.translation.activities.ratings[scale.key])).toEqual(steps)
      expect(Object.keys(en.translation.activities.ratings[scale.key])).toEqual(steps)
    },
  )

  it.each([
    [effort, 7, '7 🥵 Hart'],
    [mood, 4, '4 🙂 Gut'],
    [wind, 5, '5 🌪️ Stürmisch'],
  ])('lists number, emoji and text for $0.key', (scale, value, label) => {
    expect(ratingOptions(i18n.t, scale)).toContainEqual({ id: String(value), label })
  })

  it('reads numbers and the old names, and drops anything else', () => {
    expect(parseRating(mood, '3')).toBe(3)
    expect(parseRating(mood, 'VERY_GOOD')).toBe(5)
    expect(parseRating(wind, 'CALM')).toBe(1)
    expect(parseRating(effort, 10)).toBe(10)
    expect(parseRating(effort, '11')).toBeUndefined()
    expect(parseRating(wind, 'GOOD')).toBeUndefined()
    expect(parseRating(wind, null)).toBeUndefined()
  })

  it('colours every scale from low to high', () => {
    expect(ratingPalette(effort, 1)).toBe(ratingPalette(mood, 1))
    expect(ratingPalette(effort, 10)).toBe(ratingPalette(wind, 5))
  })
})
