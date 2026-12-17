import { useEffect, useRef } from 'react'

type Entry = { readonly id: string; readonly name: string; readonly color?: string | null }

const shown = ({ name, color }: Entry) => JSON.stringify([name, color ?? null])

/** Reloads the rows, which hold copies of tags and types, once an entry changes or is removed. */
export function useReloadOnChangedOrRemoved(entries: readonly Entry[], reload: () => void) {
  const previous = useRef(entries)
  useEffect(() => {
    const current = new Map(entries.map((entry) => [entry.id, shown(entry)]))
    const stale = previous.current.some((entry) => current.get(entry.id) !== shown(entry))
    previous.current = entries
    if (stale) reload()
  }, [entries, reload])
}
