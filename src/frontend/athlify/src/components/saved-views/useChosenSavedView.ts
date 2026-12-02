import { useState } from 'react'

/**
 * The saved view that the user picked or just saved. It counts as selected only while the page
 * still shows it (`matches`); a view whose filters happen to equal the current state is not
 * selected on its own, so the placeholder of the select stays reachable.
 */
export function useChosenSavedView<TItem extends { id: string }>(
  items: readonly TItem[],
  matches: (item: TItem) => boolean,
) {
  const [chosenId, setChosenId] = useState('')
  const chosen = items.find(({ id }) => id === chosenId)
  return { selectedId: chosen && matches(chosen) ? chosen.id : '', choose: setChosenId }
}
