import english from '../../frontend/athlify/src/i18n/locales/en.json'

/** The English interface texts, which the journeys expect to see. */
export const texts = english.translation

export function withValues(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replace(`{{${name}}}`, String(value)),
    template,
  )
}
