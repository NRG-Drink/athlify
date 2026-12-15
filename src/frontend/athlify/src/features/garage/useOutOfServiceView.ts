import { useState } from 'react'

export function useOutOfServiceView(linkedId: string | null) {
  const [view, setView] = useState({ linkedId, shown: linkedId !== null })
  if (view.linkedId !== linkedId) {
    setView({ linkedId, shown: linkedId !== null || view.shown })
  }
  const toggle = () => setView({ linkedId, shown: !view.shown })
  return [view.shown, toggle] as const
}
