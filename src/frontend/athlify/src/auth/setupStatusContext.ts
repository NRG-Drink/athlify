import { createContext, useContext, useEffect } from 'react'

/** Whether the first Administrator exists; `pending` until the server has answered. */
export type SetupStatus = 'pending' | 'uninitialized' | 'initialized'

/** What the setup page tells the login page it did before sending the user there. */
export interface SetupHandOff {
  notice: 'setupComplete' | 'alreadyComplete'
  username: string
}

export interface SetupStatusValue {
  status: SetupStatus
  handOff: SetupHandOff | null
  load: () => void
  markInitialized: (handOff?: SetupHandOff) => void
}

const initializedValue: SetupStatusValue = {
  status: 'initialized',
  handOff: null,
  load: () => {},
  markInitialized: () => {},
}

export const SetupStatusContext = createContext<SetupStatusValue>(initializedValue)

/** Without a provider (tests, previews) the instance counts as initialized. */
export function useSetupStatus(enabled = true) {
  const { status, handOff, load, markInitialized } = useContext(SetupStatusContext)
  useEffect(() => {
    if (enabled) load()
  }, [enabled, load])
  return { status, handOff, markInitialized }
}
