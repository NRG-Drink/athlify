import type { TFunction } from 'i18next'
import type { SavedViewTexts } from '../../components/saved-views/savedViewTexts'
import { maxSavedViewsPerScope } from '../../components/saved-views/useSavedViews'

/** The texts of the Dashboard presets, which word the saved views their own way. */
export function dashboardViewTexts(t: TFunction): SavedViewTexts {
  return {
    group: t('dashboard.filters.preset'),
    select: t('dashboard.filters.preset'),
    none: t('dashboard.filters.presetChoose'),
    loading: t('dashboard.filters.presetLoading'),
    name: t('dashboard.filters.presetName'),
    duplicateName: t('dashboard.filters.presetDuplicate'),
    create: t('dashboard.filters.presetCreate'),
    createTitle: t('dashboard.filters.presetCreateTitle'),
    createSubmit: t('dashboard.filters.presetCreateSubmit'),
    copy: t('dashboard.filters.presetCopy'),
    reset: t('dashboard.filters.presetReset'),
    save: t('dashboard.filters.presetSave'),
    saveTitle: t('dashboard.filters.presetSaveTitle'),
    saveDescription: t('dashboard.filters.presetSaveDescription'),
    saveSubmit: t('dashboard.filters.presetSaveSubmit'),
    delete: t('dashboard.filters.presetDelete'),
    deleteTitle: t('dashboard.filters.presetDeleteTitle'),
    deleteDescription: t('dashboard.filters.presetDeleteDescription'),
    discardTitle: t('dashboard.filters.presetDiscardTitle'),
    discardDescription: t('dashboard.filters.presetDiscardDescription'),
    discardSubmit: t('dashboard.filters.presetDiscardSubmit'),
    modified: t('dashboard.filters.presetModified'),
    created: t('dashboard.filters.presetCreated'),
    copied: t('dashboard.filters.presetCopied'),
    updated: t('dashboard.filters.presetUpdated'),
    deleted: t('dashboard.filters.presetDeleted'),
    loadFailed: t('dashboard.filters.presetLoadFailed'),
    saveFailed: t('dashboard.filters.presetSaveFailed'),
    updateFailed: t('dashboard.filters.presetUpdateFailed'),
    nameTaken: t('dashboard.filters.presetNameTaken'),
    deleteFailed: t('dashboard.filters.presetDeleteFailed'),
    limitReached: t('dashboard.filters.presetLimitReached', { max: maxSavedViewsPerScope }),
  }
}
