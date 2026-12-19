/** Browser keys that were renamed, from old to new. */
const renamedKeys = [
  ['athlify.bodystats.columns.v1', 'athlify.bodyStats.columns.v1'],
  ['athlify.bodystats.preferences.v1', 'athlify.bodyStats.preferences.v1'],
] as const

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
  } catch (error) {
    console.error('Could not move the remembered page settings.', error)
  }
}
