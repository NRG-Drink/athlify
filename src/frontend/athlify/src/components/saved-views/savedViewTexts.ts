import type { TFunction } from 'i18next'
import { maxSavedViewsPerScope } from './useSavedViews'

/** The texts of a page's saved-view controls; views and presets word them differently. */
export interface SavedViewTexts {
  /** Accessible name of the select. */
  select: string
  /** The empty option of the select. */
  choose: string
  /** The empty option while the views load. */
  loading: string
  /** The button that opens the save popover, and its title. */
  saveCurrent: string
  /** The name field of the save popover. */
  name: string
  duplicateName: string
  /** The button that saves inside the popover. */
  save: string
  delete: string
  loadFailed: string
  saveFailed: string
  deleteFailed: string
  limitReached: string
}

/** The texts of a grid page whose keys live under `<namespace>.views.*`. */
export function gridSavedViewTexts(
  t: TFunction,
  namespace: 'activities' | 'events' | 'bodyStats',
): SavedViewTexts {
  const key = (name: string) => `${namespace}.views.${name}`
  return {
    select: t(key('select')),
    choose: t(key('choose')),
    loading: t(key('loading')),
    saveCurrent: t(key('saveCurrent')),
    name: t(key('name')),
    duplicateName: t(key('duplicateName')),
    save: t(key('save')),
    delete: t(key('delete')),
    loadFailed: t(key('loadFailed')),
    saveFailed: t(key('saveFailed')),
    deleteFailed: t(key('deleteFailed')),
    limitReached: t(key('limitReached'), { max: maxSavedViewsPerScope }),
  }
}
