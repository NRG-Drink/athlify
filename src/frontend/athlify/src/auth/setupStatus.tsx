import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { authUrl } from './api'
import { SetupStatusContext, type SetupHandOff, type SetupStatus } from './setupStatusContext'

async function fetchInitialized(): Promise<boolean> {
  const response = await fetch(authUrl('setup/status'))
  if (!response.ok) throw new Error('The setup status could not be read.')
  const result: unknown = await response.json()
  if (typeof result !== 'object' || result === null || !('initialized' in result)) {
    throw new Error('The server returned an invalid setup status.')
  }
  return result.initialized === true
}

/**
 * Asks the server once per app start whether setup is still open. The request starts when a consumer
 * asks for it, so signed-in users never pay for it. A failed request counts as initialized: the login
 * form must stay reachable.
 */
export function SetupStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SetupStatus>('pending')
  const [handOff, setHandOff] = useState<SetupHandOff | null>(null)
  const requested = useRef(false)

  const load = useCallback(() => {
    if (requested.current) return
    requested.current = true
    fetchInitialized().then(
      (initialized) => setStatus(initialized ? 'initialized' : 'uninitialized'),
      () => setStatus('initialized'),
    )
  }, [])

  const markInitialized = useCallback((next?: SetupHandOff) => {
    requested.current = true
    setHandOff(next ?? null)
    setStatus('initialized')
  }, [])

  const value = useMemo(
    () => ({ status, handOff, load, markInitialized }),
    [status, handOff, load, markInitialized],
  )
  return <SetupStatusContext.Provider value={value}>{children}</SetupStatusContext.Provider>
}
