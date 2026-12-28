import { useSyncExternalStore } from 'react'
import { InstallPromptStore } from './InstallPromptStore'

/** Created on import, because the browser can offer installation before any component is mounted. */
const store = new InstallPromptStore(window)

export function useInstallPrompt() {
  const canInstall = useSyncExternalStore(store.subscribe, store.canInstall)
  return { canInstall, install: store.install }
}
