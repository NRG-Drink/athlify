import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useChosenSavedView } from './useChosenSavedView'
import {
  copiedSavedViewName,
  isUsableSavedViewName,
  type SavedViewControls,
  type SavedViews,
  type StoredSavedView,
} from './useSavedViews'

interface SavedViewControlsConfig<TView> {
  savedViews: SavedViews<TView>
  /** What the page shows now; `undefined` while it cannot be stored as a view. */
  current: TView | undefined
  /** Whether the page shows the stored view. */
  matches: (view: StoredSavedView<TView>) => boolean
  /** Shows a stored view on the page. */
  apply: (view: StoredSavedView<TView>) => void
  /** Resets all filters and the table to their defaults. */
  clear: () => void
  /** Where the browser remembers which view is chosen. */
  storageKey: string
}

/**
 * The toolbar controls of one page's saved views: which view is chosen, and what New, Copy, Save,
 * Delete and "no view" do. The page only says how to read, show and reset its state.
 */
export function useSavedViewControls<TView>({
  savedViews,
  current,
  matches,
  apply,
  clear,
  storageKey,
}: SavedViewControlsConfig<TView>): SavedViewControls<StoredSavedView<TView>> {
  const { t } = useTranslation()
  const { items, save, update, remove } = savedViews
  const { selectedId, isModified, choose } = useChosenSavedView(items, matches, storageKey)
  const selected = items.find(({ id }) => id === selectedId)

  const onApply = useCallback(
    (id: string) => {
      const view = items.find((item) => item.id === id)
      if (id !== '' && !view) return
      choose(id)
      if (view) apply(view)
      else clear()
    },
    [apply, choose, clear, items],
  )

  const onCreate = useCallback(
    async (rawName: string) => {
      const name = rawName.trim()
      if (current === undefined || !isUsableSavedViewName(name, items)) return false
      const id = await save(name, current)
      if (id) choose(id)
      return id !== null
    },
    [choose, current, items, save],
  )

  const onCopy = useCallback(async () => {
    if (!selected) return false
    const name = copiedSavedViewName(selected.name, t('savedViews.copySuffix'), items)
    const id = await save(name, selected, 'copied')
    if (id) choose(id)
    return id !== null
  }, [choose, items, save, selected, t])

  const onSave = useCallback(
    async (rawName: string) => {
      const name = rawName.trim()
      if (!selected || current === undefined || !isUsableSavedViewName(name, items, selected.id)) {
        return false
      }
      return update(selected.id, current, name === selected.name ? undefined : name)
    },
    [current, items, selected, update],
  )

  const onDelete = useCallback(async () => {
    if (!selected) return false
    const removed = await remove(selected.id)
    if (removed) choose('')
    return removed
  }, [choose, remove, selected])

  return {
    items,
    selectedId,
    isModified,
    status: savedViews.status,
    isSaving: savedViews.isSaving,
    changeError: savedViews.changeError,
    notice: savedViews.notice,
    canSave: current !== undefined,
    onApply,
    onCreate,
    onCopy,
    onSave,
    onDelete,
    onRetry: savedViews.retry,
  }
}
