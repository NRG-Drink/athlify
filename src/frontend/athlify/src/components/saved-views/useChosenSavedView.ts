import { useCallback, useRef, useState } from 'react'

function readChosenId(storageKey: string): string {
  try {
    return window.localStorage.getItem(storageKey) ?? ''
  } catch {
    return ''
  }
}

function writeChosenId(storageKey: string, id: string) {
  try {
    if (id) window.localStorage.setItem(storageKey, id)
    else window.localStorage.removeItem(storageKey)
  } catch (error) {
    console.error('Could not remember the selected view.', error)
  }
}

/**
 * The saved view that the user picked or just saved. It stays chosen while the page state drifts
 * away from it, so that it can be updated; `isModified` tells whether the page still shows it
 * (`matches`). A view whose filters happen to equal the current state is not chosen on its own,
 * so the placeholder of the select stays reachable. The choice is remembered in the browser
 * under `storageKey`, next to the page's filters.
 */
export function useChosenSavedView<TItem extends { id: string }>(
  items: readonly TItem[],
  matches: (item: TItem) => boolean,
  storageKey: string,
) {
  const [chosenId, setChosenId] = useState(() => readChosenId(storageKey))
  /** The last choice made, which is ahead of `selectedId` while a transition applies it. */
  const latestId = useRef(chosenId)
  const choose = useCallback(
    (id: string) => {
      latestId.current = id
      setChosenId(id)
      writeChosenId(storageKey, id)
    },
    [storageKey],
  )
  const isLatestChoice = useCallback((id: string) => latestId.current === id, [])
  const chosen = items.find(({ id }) => id === chosenId)
  return {
    selectedId: chosen?.id ?? '',
    isModified: chosen !== undefined && !matches(chosen),
    choose,
    isLatestChoice,
  }
}
