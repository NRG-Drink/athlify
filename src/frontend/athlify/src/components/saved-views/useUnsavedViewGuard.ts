import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

/**
 * Holds back leaving the page while `active`: a navigation to another path is blocked until the
 * caller proceeds or resets, and closing or reloading the tab asks the browser to confirm. Changes
 * of the query string stay on the page and are not blocked.
 */
export function useUnsavedViewGuard(active: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])

  return blocker
}
