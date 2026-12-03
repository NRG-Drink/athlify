import { useState } from 'react'

/**
 * The saved view that the user picked or just saved. It stays chosen while the page state drifts
 * away from it, so that it can be updated; `isModified` tells whether the page still shows it
 * (`matches`). A view whose filters happen to equal the current state is not chosen on its own,
 * so the placeholder of the select stays reachable.
 */
export function useChosenSavedView<TItem extends { id: string }>(
  items: readonly TItem[],
  matches: (item: TItem) => boolean,
) {
  const [chosenId, setChosenId] = useState('')
  const chosen = items.find(({ id }) => id === chosenId)
  return {
    selectedId: chosen?.id ?? '',
    isModified: chosen !== undefined && !matches(chosen),
    choose: setChosenId,
  }
}
