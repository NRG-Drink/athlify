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
 * asks for it, so signed-in users never pay for it. A failed request leaves the status `unavailable`
 * until a retry succeeds.
 */
export function SetupStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SetupStatus>('pending')
  const [handOff, setHandOff] = useState<SetupHandOff | null>(null)
  const [isRetrying, setIsRetrying] = useState(false)
  const requested = useRef(false)

  const request = useCallback(
    () =>
      fetchInitialized().then(
        (initialized) => setStatus(initialized ? 'initialized' : 'uninitialized'),
        () => setStatus('unavailable'),
      ),
    [],
  )

  const load = useCallback(() => {
    if (requested.current) return
    requested.current = true
    void request()
  }, [request])

  const retry = useCallback(() => {
    setIsRetrying(true)
    void request().finally(() => setIsRetrying(false))
  }, [request])

  const markInitialized = useCallback((next?: SetupHandOff) => {
    requested.current = true
    setHandOff(next ?? null)
    setStatus('initialized')
  }, [])

  const value = useMemo(
    () => ({ status, handOff, load, retry, isRetrying, markInitialized }),
    [status, handOff, load, retry, isRetrying, markInitialized],
  )
  return <SetupStatusContext.Provider value={value}>{children}</SetupStatusContext.Provider>
}
