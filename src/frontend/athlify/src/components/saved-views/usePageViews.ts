import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useChosenSavedView } from './useChosenSavedView'
import {
  copiedSavedViewName,
  isUsableSavedViewName,
  useSavedViews,
  type SavedViewCodec,
  type SavedViewControls,
  type SavedViewScope,
  type StoredSavedView,
} from './useSavedViews'

interface PageViewsConfig<TView> {
  scope: SavedViewScope
  /** Must not change. */
  codec: SavedViewCodec<TView>
  /** Where the browser remembers which view is chosen. */
  storageKey: string
  /** What the page shows now; `undefined` while it cannot be stored as a view. */
  current: TView | undefined
  /** Whether the page shows the stored view. */
  matches: (view: StoredSavedView<TView>) => boolean
  /** Shows a stored view on the page. */
  apply: (view: StoredSavedView<TView>) => void
  /** Resets all filters and the table to their defaults. */
  reset: () => void
}

/**
 * The saved views of one page and their toolbar controls: which view is chosen, and what New, Copy,
 * Save, Delete and "no view" do. The page only says how to read, show and reset its state.
 */
export function usePageViews<TView>({
  scope,
  codec,
  storageKey,
  current,
  matches,
  apply,
  reset,
}: PageViewsConfig<TView>): SavedViewControls<StoredSavedView<TView>> {
  const { t } = useTranslation()
  const savedViews = useSavedViews(scope, codec)
  const { items, save, update, remove } = savedViews
  const { selectedId, isModified, choose } = useChosenSavedView(items, matches, storageKey)
  const selected = items.find(({ id }) => id === selectedId)

  const onApply = useCallback(
    (id: string) => {
      const view = items.find((item) => item.id === id)
      if (id !== '' && !view) return
      choose(id)
      if (view) apply(view)
      else reset()
    },
    [apply, choose, items, reset],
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
