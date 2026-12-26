import {
  DASHBOARD_EXTRA_STORAGE_KEY,
  DASHBOARD_PREFERENCES_STORAGE_KEY,
  parseDashboardExtra,
  parseDashboardPreferences,
} from './features/dashboard/dashboardPreferences'

import {
  BODY_STATS_EXTRA_STORAGE_KEY,
  BODY_STATS_PREFERENCES_STORAGE_KEY,
  parseBodyStatsExtra,
} from './features/body-stats/bodyStatsPreferences'

/** Browser keys that were renamed, from old to new. */
const renamedKeys = [
  ['athlify.bodystats.columns.v1', 'athlify.bodyStats.columns.v1'],
  ['athlify.bodystats.preferences.v1', 'athlify.bodyStats.preferences.v1'],
] as const

/** Set once the filters remembered beside a chosen view say that they have no start date. */
const TIME_RANGE_MARKER = 'athlify.timeRangeDefault.v1'

/** The keys of each grid page for its chosen view and its remembered filters. */
const chosenViewSearches = [
  ['athlify.activities.view.v1', 'athlify.activities.search.v1'],
  ['athlify.bodyStats.view.v1', 'athlify.bodyStats.search.v1'],
  ['athlify.events.view.v1', 'athlify.events.search.v1'],
] as const

function keepChosenViewsUnbounded(storage: Storage) {
  if (storage.getItem(TIME_RANGE_MARKER) !== null) return
  for (const [viewKey, searchKey] of chosenViewSearches) {
    if (storage.getItem(viewKey) === null) continue
    const search = new URLSearchParams(storage.getItem(searchKey) ?? '')
    if (search.has('from')) continue
    search.set('from', '')
    storage.setItem(searchKey, search.toString())
  }
  storage.setItem(TIME_RANGE_MARKER, 'done')
}

function splitDashboardPreferences(storage: Storage) {
  const raw = storage.getItem(DASHBOARD_PREFERENCES_STORAGE_KEY)
  if (raw === null || storage.getItem(DASHBOARD_EXTRA_STORAGE_KEY) !== null) return
  storage.setItem(DASHBOARD_EXTRA_STORAGE_KEY, JSON.stringify(parseDashboardExtra(raw)))
  storage.setItem(DASHBOARD_PREFERENCES_STORAGE_KEY, JSON.stringify(parseDashboardPreferences(raw)))
}

function splitBodyStatsPreferences(storage: Storage) {
  const raw = storage.getItem(BODY_STATS_PREFERENCES_STORAGE_KEY)
  if (raw === null || storage.getItem(BODY_STATS_EXTRA_STORAGE_KEY) !== null) return
  const { chartKinds, chartGrouping, ...others } = JSON.parse(raw) as Record<string, unknown>
  if (chartKinds === undefined && chartGrouping === undefined) return
  storage.setItem(BODY_STATS_EXTRA_STORAGE_KEY, JSON.stringify(parseBodyStatsExtra(raw)))
  storage.setItem(BODY_STATS_PREFERENCES_STORAGE_KEY, JSON.stringify(others))
}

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
    splitBodyStatsPreferences(storage)
    keepChosenViewsUnbounded(storage)
  } catch (error) {
    console.error('Could not move the remembered page settings.', error)
  }
}
