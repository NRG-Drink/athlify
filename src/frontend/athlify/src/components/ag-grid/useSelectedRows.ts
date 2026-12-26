import { useCallback, useMemo, useState } from 'react'

/**
 * The rows the user ticked in a grid. They are kept here, not in the grid, because a server-paged
 * grid drops its rows when it reloads.
 */
export function useSelectedRows<TRow extends { id: string }>() {
  const [rows, setRows] = useState<TRow[]>([])

  const ids = useMemo(() => new Set(rows.map(({ id }) => id)), [rows])

  const toggle = useCallback(
    (row: TRow) =>
      setRows((current) =>
        current.some(({ id }) => id === row.id)
          ? current.filter(({ id }) => id !== row.id)
          : [...current, row],
      ),
    [],
  )

  const deselect = useCallback(
    (gone: readonly string[]) =>
      setRows((current) => current.filter(({ id }) => !gone.includes(id))),
    [],
  )

  const clear = useCallback(() => setRows([]), [])

  return { rows, ids, toggle, deselect, clear }
}
