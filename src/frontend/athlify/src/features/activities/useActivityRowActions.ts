import type { CellValueChangedEvent } from 'ag-grid-community'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toaster } from '../../components/ui/toaster'
import type { ActivityRow } from './ActivitiesGridTypes'
import { activityInputFromCellChange, savesNothingNew } from './activityCellEdit'
import type { MountableGadget } from './mountedGadgets'
import { useActivityMutations } from './useActivityMutations'

/** Event source of a cell put back after a rejected edit; that change is not an edit to save. */
const RESTORE_SOURCE = 'restore'

interface UseActivityRowActionsOptions {
  reloadRows: () => void
  onAddedOrRemoved: () => void
  /** An activity is gone, deleted here or elsewhere. */
  onRemoved: (id: string) => void
  /** The gadgets with their bicycles: choosing a bicycle adds the ones mounted on it. */
  mountable: readonly MountableGadget[]
}

/** Cell edits and deletes of activities in the grid, with their toasts. */
export function useActivityRowActions({
  reloadRows,
  onAddedOrRemoved,
  onRemoved,
  mountable,
}: UseActivityRowActionsOptions) {
  const { t } = useTranslation()
  const mutations = useActivityMutations()
  const [deleting, setDeleting] = useState<ActivityRow | null>(null)
  const deleted = useRef(false)

  const onCellValueChanged = useCallback(
    (event: CellValueChangedEvent<ActivityRow>) => {
      const { data: row, oldValue, newValue, node, column, source } = event
      if (!row || oldValue === newValue || source === RESTORE_SOURCE) return

      const field = column.getColId()
      const restoreCell = () => node.setDataValue(field, oldValue, RESTORE_SOURCE)
      const change = activityInputFromCellChange(
        row,
        field,
        newValue,
        t,
        field === 'bike' ? { previousValue: oldValue, mountable } : undefined,
      )
      if (!change || 'error' in change) {
        restoreCell()
        toaster.create({
          type: 'error',
          title: t(
            change
              ? 'activities.edit.errors.validationFailed'
              : 'activities.edit.errors.saveFailed',
          ),
          description: change?.error,
        })
        return
      }

      const { field: rowField, valueSetter } = column.getColDef()
      if (
        rowField &&
        !valueSetter &&
        savesNothingNew({ ...row, [field]: oldValue }, change.input)
      ) {
        restoreCell()
        return
      }

      mutations.update(row.id, change.input, {
        onSuccess: reloadRows,
        onGone: () => {
          onRemoved(row.id)
          reloadRows()
        },
        onFailure: restoreCell,
      })
    },
    [mountable, mutations, onRemoved, reloadRows, t],
  )

  const requestDelete = useCallback((row: ActivityRow) => {
    deleted.current = false
    setDeleting(row)
  }, [])

  const cancelDelete = useCallback(() => setDeleting(null), [])

  const confirmDelete = () => {
    if (!deleting) return
    mutations.remove(deleting.id, {
      onSettled: (removed) => {
        deleted.current = removed
        if (removed) {
          onRemoved(deleting.id)
          reloadRows()
          onAddedOrRemoved()
        }
        setDeleting(null)
      },
    })
  }

  return {
    onCellValueChanged,
    isUpdating: mutations.isUpdating,
    isDeleting: mutations.isDeleting,
    deleting,
    requestDelete,
    cancelDelete,
    confirmDelete,
    /** Whether the last delete removed the row, so the focus moves to the result count. */
    wasDeleted: () => deleted.current,
  }
}
