import { useState } from 'react'
import type { SavedViewControls } from '../saved-views/useSavedViews'

export type SavedViewDialog = 'create' | 'save' | 'delete'

type SavedView = { id: string; name: string }

/** Which dialog of the saved views is open, and what choosing, submitting and confirming do. */
export function useSavedViewDialogs<TItem extends SavedView>(views: SavedViewControls<TItem>) {
  const [dialog, setDialog] = useState<SavedViewDialog | null>(null)
  const [name, setName] = useState('')
  const [pendingId, setPendingId] = useState<string | null>(null)

  const selectedName = views.items.find(({ id }) => id === views.selectedId)?.name ?? ''
  const trimmedName = name.trim()
  const duplicateName = views.items.some(
    (view) =>
      (dialog === 'create' || view.id !== views.selectedId) &&
      view.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase(),
  )

  const open = (next: SavedViewDialog) => {
    setName(next === 'save' ? selectedName : '')
    setDialog(next)
  }

  const choose = (id: string) => {
    if (id === views.selectedId) return
    if (views.isModified) setPendingId(id)
    else views.onApply(id)
  }

  const submit = async () => {
    const done = dialog === 'create' ? await views.onCreate(name) : await views.onSave(name)
    if (done) setDialog(null)
  }

  const confirmDelete = async () => {
    await views.onDelete()
    setDialog(null)
  }

  const confirmDiscard = () => {
    if (pendingId !== null) views.onApply(pendingId)
    setPendingId(null)
  }

  return {
    dialog,
    name,
    setName,
    selectedName,
    trimmedName,
    duplicateName,
    discarding: pendingId !== null,
    open,
    choose,
    submit,
    confirmDelete,
    confirmDiscard,
    close: () => setDialog(null),
    keepChanges: () => setPendingId(null),
  }
}

export type SavedViewDialogsState = ReturnType<typeof useSavedViewDialogs>
