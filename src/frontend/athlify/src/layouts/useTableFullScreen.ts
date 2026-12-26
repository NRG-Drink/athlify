import { useCallback } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { paths } from '../navigation/paths'

/** URL parameter of the full screen table view. */
export const FULL_SCREEN_PARAM = 'fullscreen'

const TABLE_PATHS: readonly string[] = [
  paths.dashboard,
  paths.activities,
  paths.bodyStats,
  paths.events,
]

/** Writes the full screen parameter of the current URL into parameters that are built from scratch. */
export function keepFullScreen(current: URLSearchParams, next: URLSearchParams): URLSearchParams {
  const value = current.get(FULL_SCREEN_PARAM)
  if (value !== null) next.set(FULL_SCREEN_PARAM, value)
  return next
}

/** The full screen view of a table page; the URL holds it, so a reload keeps it and back leaves it. */
export function useTableFullScreen() {
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const fullScreen = params.get(FULL_SCREEN_PARAM) === '1' && TABLE_PATHS.includes(pathname)

  const enter = useCallback(
    () =>
      setParams((current) => {
        const next = new URLSearchParams(current)
        next.set(FULL_SCREEN_PARAM, '1')
        return next
      }),
    [setParams],
  )
  const exit = useCallback(
    () =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete(FULL_SCREEN_PARAM)
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  return { fullScreen, enter, exit }
}
