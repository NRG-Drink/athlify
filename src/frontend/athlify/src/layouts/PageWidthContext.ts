import { createContext } from 'react'
import type { PageWidthPreferences } from './pageWidthPreferences'

export interface PageWidthContextValue {
  fullWidthByPage: PageWidthPreferences
  setFullWidth: (page: string, fullWidth: boolean) => void
}

export const PageWidthContext = createContext<PageWidthContextValue>({
  fullWidthByPage: {},
  setFullWidth: () => undefined,
})
