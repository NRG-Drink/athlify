import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FULL_SCREEN_PARAM, keepFullScreen } from '../layouts/useTableFullScreen'

const NO_PARAMS: readonly string[] = []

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

function withoutParams(params: URLSearchParams, ignored: readonly string[]): string {
  const kept = new URLSearchParams(params)
  for (const name of ignored) kept.delete(name)
  return kept.toString()
}

/**
 * Keeps the URL filters of a page in the browser, so they come back when the user returns to the
 * page or reloads it. A page opened with its own URL parameters, such as from a link, keeps them.
 * It returns false until the remembered filters are in the URL: a page that writes the URL from
 * its own, older state must not mount before that. Parameters in `ignoredParams` stay in the URL but are
 * not remembered, such as the id of an open dialog.
 */
export function useRememberedSearch(
  storageKey: string,
  ignoredParams: readonly string[] = NO_PARAMS,
): boolean {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.toString()
  const neverRemembered = [...ignoredParams, FULL_SCREEN_PARAM]
  const remembered = withoutParams(searchParams, neverRemembered)
  const own = withoutParams(searchParams, [FULL_SCREEN_PARAM])
  const readRemembered = () =>
    withoutParams(new URLSearchParams(readSearch(storageKey)), neverRemembered)
  const [restoring, setRestoring] = useState(() => own === '' && readRemembered() !== '')
  const toRestore = restoring ? readRemembered() : ''

  const restored = restoring && own !== ''
  if (restored) setRestoring(false)

  useEffect(() => {
    if (restoring && !restored) {
      setSearchParams(keepFullScreen(new URLSearchParams(search), new URLSearchParams(toRestore)), {
        replace: true,
      })
    } else if (!restoring) {
      writeSearch(storageKey, remembered)
    }
  }, [restoring, restored, remembered, search, toRestore, storageKey, setSearchParams])

  return !restoring
}

/** Changes the remembered filters of a page that is being left before its URL could take the change. */
export function updateRememberedSearch(
  storageKey: string,
  update: (params: URLSearchParams) => URLSearchParams,
) {
  writeSearch(storageKey, update(new URLSearchParams(readSearch(storageKey))).toString())
}
