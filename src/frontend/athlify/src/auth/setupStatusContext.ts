import { createContext, useContext, useEffect } from 'react'

/**
 * Whether the first Administrator exists; `pending` until the server has answered and `unavailable` when
 * it could not answer.
 */
export type SetupStatus = 'pending' | 'uninitialized' | 'initialized' | 'unavailable'

/** What the setup page tells the login page it did before sending the user there. */
export interface SetupHandOff {
  notice: 'setupComplete' | 'alreadyComplete'
  username: string
}

export interface SetupStatusValue {
  status: SetupStatus
  handOff: SetupHandOff | null
  load: () => void
  retry: () => void
  isRetrying: boolean
  markInitialized: (handOff?: SetupHandOff) => void
}

const initializedValue: SetupStatusValue = {
  status: 'initialized',
  handOff: null,
  load: () => {},
  retry: () => {},
  isRetrying: false,
  markInitialized: () => {},
}

export const SetupStatusContext = createContext<SetupStatusValue>(initializedValue)

/** Without a provider (tests, previews) the instance counts as initialized. */
export function useSetupStatus(enabled = true) {
  const { status, handOff, load, retry, isRetrying, markInitialized } =
    useContext(SetupStatusContext)
  useEffect(() => {
    if (enabled) load()
  }, [enabled, load])
  return { status, handOff, retry, isRetrying, markInitialized }
}
