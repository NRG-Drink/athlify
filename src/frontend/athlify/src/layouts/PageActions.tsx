import { useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { PageActionsContext, type PageActionSlot } from './PageActionsContext'

interface PageActionsProps {
  slot: PageActionSlot
  /** Position among the actions of the slot, lowest first. */
  order?: number
  children: ReactNode
}

function createActionsNode(order: number) {
  const node = document.createElement('div')
  Object.assign(node.style, {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '0.5rem',
    order: String(order),
  })
  return node
}

/**
 * Shows buttons of a page or of its grid in the slot of the surrounding layout. Without a target
 * they stay where they are declared. The buttons stay mounted when the target changes.
 */
export function PageActions({ slot, order = 0, children }: PageActionsProps) {
  const registry = useContext(PageActionsContext)
  const target = registry?.targets[slot]
  const [node] = useState(() => createActionsNode(order))
  const [inline, setInline] = useState<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    const parent = target ?? inline
    parent?.appendChild(node)
    return () => node.remove()
  }, [target, inline, node])

  if (!registry) return children

  return (
    <>
      <div ref={setInline} style={{ display: 'contents' }} />
      {createPortal(children, node)}
    </>
  )
}
