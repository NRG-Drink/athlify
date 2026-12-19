import { useCallback, useContext } from 'react'
import { PageActionsContext, type PageActionSlot } from './PageActionsContext'

/** Where the actions of one slot appear. Mount only one target per slot at a time. */
export function PageActionsTarget({ slot }: { slot: PageActionSlot }) {
  const register = useContext(PageActionsContext)?.register
  const ref = useCallback(
    (element: HTMLDivElement | null) => register?.(slot, element),
    [register, slot],
  )

  return <div ref={ref} style={{ display: 'contents' }} />
}
