import { useCallback, useContext } from 'react'
import { PageWidthContext } from './PageWidthContext'

/** Whether the table of a page uses the full screen width, and the setter that remembers the choice. */
export function usePageFullWidth(page: string) {
  const { fullWidthByPage, setFullWidth } = useContext(PageWidthContext)
  const onChange = useCallback(
    (fullWidth: boolean) => setFullWidth(page, fullWidth),
    [page, setFullWidth],
  )

  return [fullWidthByPage[page] === true, onChange] as const
}
