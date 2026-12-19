import {
  DASHBOARD_EXTRA_STORAGE_KEY,
  DASHBOARD_PREFERENCES_STORAGE_KEY,
  parseDashboardExtra,
  parseDashboardPreferences,
} from './features/dashboard/dashboardPreferences'

/** Browser keys that were renamed, from old to new. */
const renamedKeys = [
  ['athlify.bodystats.columns.v1', 'athlify.bodyStats.columns.v1'],
  ['athlify.bodystats.preferences.v1', 'athlify.bodyStats.preferences.v1'],
] as const

/** The Dashboard's charts and table width move out of its preferences into a key of their own. */
function splitDashboardPreferences(storage: Storage) {
  const raw = storage.getItem(DASHBOARD_PREFERENCES_STORAGE_KEY)
  if (raw === null || storage.getItem(DASHBOARD_EXTRA_STORAGE_KEY) !== null) return
  storage.setItem(DASHBOARD_EXTRA_STORAGE_KEY, JSON.stringify(parseDashboardExtra(raw)))
  storage.setItem(DASHBOARD_PREFERENCES_STORAGE_KEY, JSON.stringify(parseDashboardPreferences(raw)))
}

/**
 * Moves what the browser remembers to the current keys, so nobody loses a layout. It keeps a value
 * that already exists under the new key, and running it again changes nothing.
 */
export function migratePageStorage() {
  try {
    const storage = window.localStorage
    for (const [oldKey, newKey] of renamedKeys) {
      const value = storage.getItem(oldKey)
      if (value === null) continue
      if (storage.getItem(newKey) === null) storage.setItem(newKey, value)
      storage.removeItem(oldKey)
    }
    splitDashboardPreferences(storage)
  } catch (error) {
    console.error('Could not move the remembered page settings.', error)
  }
}
