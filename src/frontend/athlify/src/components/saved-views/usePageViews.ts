import { startTransition, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { movedTo } from './movedTo'
import { useChosenSavedView } from './useChosenSavedView'
import {
  copiedSavedViewName,
  isUsableSavedViewName,
  useSavedViews,
  type SavedViewCodec,
  type SavedViewControls,
  type SavedViewScope,
  type SavedViewUndoKind,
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
  /** Shows a stored view, or an earlier state of the page, on the page. */
  apply: (view: TView) => void
  /** Resets all filters and the table to their defaults. */
  reset: () => void
}

type PendingUndo<TView> =
  | { kind: 'switch' | 'discard'; name: string; viewId: string; state: TView }
  | { kind: 'save'; name: string; view: StoredSavedView<TView> }
  | { kind: 'delete'; name: string; view: StoredSavedView<TView>; place: number }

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
  const { items, save, update, remove, reorder, recolor } = savedViews
  const { selectedId, isModified, choose, isLatestChoice } = useChosenSavedView(
    items,
    matches,
    storageKey,
  )
  const selected = items.find(({ id }) => id === selectedId)
  const [pending, setPending] = useState<PendingUndo<TView> | null>(null)
  const [wantedId, setWantedId] = useState<string | null>(null)

  const leftBehind = useCallback(
    (kind: Extract<SavedViewUndoKind, 'switch' | 'discard'>): PendingUndo<TView> | null =>
      current !== undefined && (selectedId === '' || isModified)
        ? { kind, name: selected?.name ?? '', viewId: selectedId, state: current }
        : null,
    [current, isModified, selected, selectedId],
  )

  const show = useCallback(
    (id: string) => {
      const view = items.find((item) => item.id === id)
      startTransition(() => {
        choose(id)
        if (view) apply(view)
        else reset()
      })
    },
    [apply, choose, items, reset],
  )

  const onApply = useCallback(
    (id: string) => {
      if (id !== '' && (isLatestChoice(id) || !items.some((item) => item.id === id))) return
      if (isModified) {
        setWantedId(id)
        return
      }
      setPending(leftBehind('switch'))
      show(id)
    },
    [isLatestChoice, isModified, items, leftBehind, show],
  )

  const onSave = useCallback(async () => {
    if (!selected || current === undefined) return false
    const saved = await update(selected.id, current)
    if (saved) setPending({ kind: 'save', name: selected.name, view: selected })
    return saved
  }, [current, selected, update])

  const onSaveAndSwitch = useCallback(async () => {
    if (wantedId === null) return
    const saved = await onSave()
    setWantedId(null)
    if (saved) show(wantedId)
  }, [onSave, show, wantedId])

  const onDiscardAndSwitch = useCallback(() => {
    if (wantedId === null) return
    setWantedId(null)
    setPending(null)
    show(wantedId)
  }, [show, wantedId])

  const onStay = useCallback(() => setWantedId(null), [])

  const onDiscard = useCallback(() => {
    if (!selected) return
    startTransition(() => {
      setPending(leftBehind('discard'))
      apply(selected)
    })
  }, [apply, leftBehind, selected])

  const onCreate = useCallback(
    async (rawName: string) => {
      const name = rawName.trim()
      if (current === undefined || !isUsableSavedViewName(name, items)) return false
      const id = await save(name, current)
      if (!id) return false
      setPending(null)
      choose(id)
      return true
    },
    [choose, current, items, save],
  )

  const onCopy = useCallback(async () => {
    if (!selected) return false
    const name = copiedSavedViewName(selected.name, t('savedViews.copySuffix'), items)
    const id = await save(name, selected, 'copied', selected.color)
    if (!id) return false
    setPending(null)
    choose(id)
    return true
  }, [choose, items, save, selected, t])

  const onRename = useCallback(
    async (rawName: string) => {
      const name = rawName.trim()
      if (!selected || !isUsableSavedViewName(name, items, selected.id)) return false
      if (name === selected.name) return true
      const renamed = await update(selected.id, selected, name)
      if (renamed) setPending(null)
      return renamed
    },
    [items, selected, update],
  )

  const onDelete = useCallback(async () => {
    if (!selected) return false
    const place = items.indexOf(selected)
    const removed = await remove(selected.id)
    if (!removed) return false
    setPending({ kind: 'delete', name: selected.name, view: selected, place })
    choose('')
    return true
  }, [choose, items, remove, selected])

  const onUndo = useCallback(async () => {
    if (!pending) return
    switch (pending.kind) {
      case 'switch':
      case 'discard':
        startTransition(() => {
          setPending(leftBehind('switch'))
          choose(pending.viewId)
          apply(pending.state)
        })
        return
      case 'save':
        if (await update(pending.view.id, pending.view, pending.view.name)) setPending(null)
        return
      case 'delete': {
        const name = isUsableSavedViewName(pending.view.name, items)
          ? pending.view.name
          : copiedSavedViewName(pending.view.name, t('savedViews.copySuffix'), items)
        const id = await save(name, pending.view, 'created', pending.view.color)
        if (!id) return
        setPending(null)
        if (selectedId === '') choose(id)
        if (pending.place < items.length) {
          const ids = items.map((item) => item.id)
          await reorder(movedTo(ids, id, pending.place))
        }
      }
    }
  }, [apply, choose, items, leftBehind, pending, reorder, save, selectedId, t, update])

  const onDismissUndo = useCallback(() => setPending(null), [])

  return {
    items,
    selectedId,
    isModified,
    status: savedViews.status,
    isSaving: savedViews.isSaving,
    changeError: savedViews.changeError,
    notice: savedViews.notice,
    canSave: current !== undefined,
    undo: pending && { kind: pending.kind, name: pending.name },
    onApply,
    switchQuestion: wantedId !== null && selected ? { id: wantedId, name: selected.name } : null,
    onSaveAndSwitch,
    onDiscardAndSwitch,
    onStay,
    onDiscard,
    onCreate,
    onCopy,
    onSave,
    onRename,
    onDelete,
    onReorder: reorder,
    onRecolor: recolor,
    onUndo,
    onDismissUndo,
    onRetry: savedViews.retry,
  }
}
