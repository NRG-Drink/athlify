import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

function readSearch(storageKey: string): string {
  try {
    return window.localStorage.getItem(storageKey) ?? ''
  } catch {
    return ''
  }
}

function writeSearch(storageKey: string, search: string) {
  try {
    if (search) window.localStorage.setItem(storageKey, search)
    else window.localStorage.removeItem(storageKey)
  } catch (error) {
    console.error('Could not remember the page filters.', error)
  }
}

/**
 * Keeps the URL filters of a page in the browser, so they come back when the user returns to the
 * page or reloads it. A page opened with its own URL parameters, such as from a link, keeps them.
 * It returns false until the remembered filters are in the URL: a page that writes the URL from
 * its own, older state must not mount before that.
 */
export function useRememberedSearch(storageKey: string): boolean {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.toString()
  const [restoring, setRestoring] = useState(() => search === '' && readSearch(storageKey) !== '')

  const restored = restoring && search !== ''
  if (restored) setRestoring(false)

  useEffect(() => {
    if (restoring && !restored) {
      setSearchParams(new URLSearchParams(readSearch(storageKey)), { replace: true })
    } else if (!restoring) {
      writeSearch(storageKey, search)
    }
  }, [restoring, restored, search, storageKey, setSearchParams])

  return !restoring
}

/** Changes the remembered filters of a page that is being left before its URL could take the change. */
export function updateRememberedSearch(
  storageKey: string,
  update: (params: URLSearchParams) => URLSearchParams,
) {
  writeSearch(storageKey, update(new URLSearchParams(readSearch(storageKey))).toString())
}
