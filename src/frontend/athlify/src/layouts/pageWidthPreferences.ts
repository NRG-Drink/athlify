export const PAGE_WIDTH_STORAGE_KEY = 'athlify.layout.pageWidth.v1'

/** Whether a page shows its content at the full screen width, by page key; absent means limited. */
export type PageWidthPreferences = Readonly<Record<string, boolean>>

export function parsePageWidthPreferences(raw: string | null): PageWidthPreferences {
  if (!raw) return {}
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {}
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
      ),
    )
  } catch {
    return {}
  }
}

export function readPageWidthPreferences(): PageWidthPreferences {
  try {
    return parsePageWidthPreferences(window.localStorage.getItem(PAGE_WIDTH_STORAGE_KEY))
  } catch (error) {
    console.error('Could not restore the page width preferences.', error)
    return {}
  }
}

export function writePageWidthPreferences(preferences: PageWidthPreferences) {
  try {
    window.localStorage.setItem(PAGE_WIDTH_STORAGE_KEY, JSON.stringify(preferences))
  } catch (error) {
    console.error('Could not save the page width preferences.', error)
  }
}
