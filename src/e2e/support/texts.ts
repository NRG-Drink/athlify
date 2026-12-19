import german from '../../frontend/athlify/src/i18n/locales/de.json'

/** The German interface texts, which the journeys expect to see. */
export const texts = german.translation

export function withValues(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replace(`{{${name}}}`, String(value)),
    template,
  )
}
