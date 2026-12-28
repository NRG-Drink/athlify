import { startTransition, useCallback, useLayoutEffect, useState } from 'react'

// Relay keeps the result of a query, errors included, for as long as the same query, variables and
// fetch key are asked for. A page that remounts after a failed load would show the old error
// before it fetches again, so every mount (and every retry) gets a key nobody used before.
// A key counts as used once its mount commits: React discards and repeats renders before that, and a
// new key each time would send the query again.
let lastKey = 0

/** A fresh `fetchKey` for `useLazyLoadQuery` per mount, and a `retry` that refetches. */
export function useFetchKey(): [fetchKey: number, retry: () => void] {
  const [fetchKey, setFetchKey] = useState(() => lastKey + 1)
  useLayoutEffect(() => {
    lastKey = Math.max(lastKey, fetchKey)
  }, [fetchKey])
  const retry = useCallback(() => startTransition(() => setFetchKey(() => ++lastKey)), [])
  return [fetchKey, retry]
}
