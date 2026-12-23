import german from '../../../src/frontend/athlify/src/i18n/locales/de.json'
import english from '../../../src/frontend/athlify/src/i18n/locales/en.json'

type TextNode = string | { [key: string]: TextNode }

export type Language = 'en' | 'de'

export type TextValues = Record<string, string | number>

export type TableArea = 'activities' | 'bodyStats' | 'events' | 'dashboard'

export interface ColumnText {
  label: string
  hint: string
}

/** Where the app keeps the header labels and hints of each table. */
const columnKeys: Record<TableArea, { labels: string; hints: string }> = {
  activities: { labels: 'activities.columns', hints: 'activities.columnHints' },
  bodyStats: { labels: 'bodyStats.columns', hints: 'bodyStats.columnHints' },
  events: { labels: 'events.columns', hints: 'events.columnHints' },
  dashboard: { labels: 'dashboard.table', hints: 'dashboard.table.columnHints' },
}

/** Columns that hold buttons instead of data. */
const buttonColumns = ['actions', 'select']

const translations: Record<Language, TextNode> = {
  en: english.translation as TextNode,
  de: german.translation as TextNode,
}

function findNode(key: string, language: Language = 'en'): TextNode | undefined {
  return key
    .split('.')
    .reduce<TextNode | undefined>(
      (node, part) => (typeof node === 'object' ? node[part] : undefined),
      translations[language],
    )
}

export function appText(key: string, values: TextValues = {}, language: Language = 'en'): string {
  const text = findNode(key, language)
  if (typeof text !== 'string') throw new Error(`The app has no text "${key}" in ${language}.json.`)
  return text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    if (!(name in values)) throw new Error(`The app text "${key}" needs a value for "${name}".`)
    return String(values[name])
  })
}

export function columnTexts(area: TableArea): ColumnText[] {
  const keys = columnKeys[area]
  if (!keys) throw new Error(`There is no table "${area}".`)
  const hints = findNode(keys.hints)
  if (typeof hints !== 'object') throw new Error(`The app has no texts "${keys.hints}" in en.json.`)
  return Object.keys(hints)
    .filter((id) => !buttonColumns.includes(id))
    .map((id) => ({ label: appText(`${keys.labels}.${id}`), hint: appText(`${keys.hints}.${id}`) }))
}
