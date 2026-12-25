import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toaster } from '../ui/toaster'

/**
 * Toast for an item added through a form, once the table has loaded again: it says when the item is
 * not among the shown rows and then offers to open it.
 */
export function useAddedNotice<Row>(
  /** A new object per load, so a count that stays the same is still noticed. */
  result: { count: number } | null,
  /** Translation namespace holding `add.success` and `add.hiddenByFilters`. */
  namespace: string,
  onOpen: (row: Row) => void,
) {
  const { t } = useTranslation()
  const added = useRef<{ row: Row; countBefore: number } | null>(null)

  useEffect(() => {
    const pending = added.current
    if (!result || !pending) return
    added.current = null
    const shown = result.count > pending.countBefore
    toaster.create({
      type: 'success',
      title: t(shown ? `${namespace}.add.success` : `${namespace}.add.hiddenByFilters`),
      action: shown ? undefined : { label: t('form.open'), onClick: () => onOpen(pending.row) },
    })
  }, [namespace, onOpen, result, t])

  return useCallback(
    (row: Row) => {
      added.current = { row, countBefore: result?.count ?? 0 }
    },
    [result],
  )
}
