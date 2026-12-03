import type { TFunction } from 'i18next'
import { maxSavedViewsPerScope } from './useSavedViews'

/** The texts of a page's saved-view controls; views and presets word them differently. */
export interface SavedViewTexts {
  /** The description label of the whole control. */
  group: string
  /** Accessible name of the select. */
  select: string
  /** The option that chooses no view and resets all settings. */
  none: string
  /** The empty option while the views load. */
  loading: string
  /** The name field of the dialogs. */
  name: string
  duplicateName: string
  /** The button that opens the dialog for a new view, its title and its submit button. */
  create: string
  createTitle: string
  createSubmit: string
  /** The button that copies the selected view. */
  copy: string
  /** The button that drops the changes and shows the selected view as it is stored. */
  reset: string
  /** The button that overwrites the selected view. */
  save: string
  saveTitle: string
  saveDescription: string
  saveSubmit: string
  /** The button that deletes the selected view, and its dialog. */
  delete: string
  deleteTitle: string
  deleteDescription: string
  /** The dialog that warns before unsaved changes of the selected view are dropped. */
  discardTitle: string
  discardDescription: string
  discardSubmit: string
  /** Marks the selected view in the select while the page differs from it. */
  modified: string
  /** Announced after a change succeeded. */
  created: string
  copied: string
  updated: string
  deleted: string
  loadFailed: string
  saveFailed: string
  updateFailed: string
  nameTaken: string
  deleteFailed: string
  limitReached: string
}

const textNames = [
  'group',
  'select',
  'loading',
  'name',
  'duplicateName',
  'create',
  'createTitle',
  'createSubmit',
  'copy',
  'reset',
  'save',
  'saveTitle',
  'saveDescription',
  'saveSubmit',
  'delete',
  'deleteTitle',
  'deleteDescription',
  'discardTitle',
  'discardDescription',
  'discardSubmit',
  'modified',
  'created',
  'copied',
  'updated',
  'deleted',
  'loadFailed',
  'saveFailed',
  'updateFailed',
  'nameTaken',
  'deleteFailed',
] as const satisfies readonly (keyof SavedViewTexts)[]

/** The texts of a grid page whose keys live under `<namespace>.views.*`. */
export function gridSavedViewTexts(
  t: TFunction,
  namespace: 'activities' | 'events' | 'bodyStats',
): SavedViewTexts {
  const key = (name: string) => `${namespace}.views.${name}`
  return {
    ...(Object.fromEntries(textNames.map((name) => [name, t(key(name))])) as Record<
      (typeof textNames)[number],
      string
    >),
    none: t(key('choose')),
    limitReached: t(key('limitReached'), { max: maxSavedViewsPerScope }),
  }
}
