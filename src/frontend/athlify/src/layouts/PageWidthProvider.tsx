import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { PageWidthContext } from './PageWidthContext'
import {
  readPageWidthPreferences,
  writePageWidthPreferences,
  type PageWidthPreferences,
} from './pageWidthPreferences'

/** Remembers per page whether its table uses the full screen width. */
export function PageWidthProvider({ children }: { children: ReactNode }) {
  const [fullWidthByPage, setFullWidthByPage] =
    useState<PageWidthPreferences>(readPageWidthPreferences)

  const setFullWidth = useCallback((page: string, fullWidth: boolean) => {
    setFullWidthByPage((current) => {
      const next = { ...current, [page]: fullWidth }
      writePageWidthPreferences(next)
      return next
    })
  }, [])

  const value = useMemo(() => ({ fullWidthByPage, setFullWidth }), [fullWidthByPage, setFullWidth])

  return <PageWidthContext.Provider value={value}>{children}</PageWidthContext.Provider>
}
