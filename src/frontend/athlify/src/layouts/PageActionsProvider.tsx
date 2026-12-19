import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { PageActionsContext, type PageActionsRegistry } from './PageActionsContext'

export function PageActionsProvider({ children }: { children: ReactNode }) {
  const [targets, setTargets] = useState<PageActionsRegistry['targets']>({})
  const register = useCallback<PageActionsRegistry['register']>((slot, element) => {
    setTargets((current) =>
      (current[slot] ?? null) === element ? current : { ...current, [slot]: element },
    )
  }, [])
  const value = useMemo(() => ({ targets, register }), [targets, register])

  return <PageActionsContext.Provider value={value}>{children}</PageActionsContext.Provider>
}
