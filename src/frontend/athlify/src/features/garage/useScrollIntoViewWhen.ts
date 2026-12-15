import { useEffect, useRef } from 'react'

export function useScrollIntoViewWhen<Target extends HTMLElement>(active: boolean) {
  const ref = useRef<Target>(null)
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'center', inline: 'nearest' })
  }, [active])
  return ref
}
