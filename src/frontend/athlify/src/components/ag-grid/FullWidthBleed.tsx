import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'
import { useTableFullScreen } from '../../layouts/useTableFullScreen'

/** Lets a table use the full screen width when the user chose it; the rest of the page keeps its width. */
export function FullWidthBleed({ page, children }: { page: string; children: ReactNode }) {
  const [chosen] = usePageFullWidth(page)
  const { fullScreen } = useTableFullScreen()
  const fullWidth = chosen && !fullScreen

  return (
    <Box
      data-full-width={fullWidth}
      width={fullWidth ? '100cqw' : undefined}
      marginInlineStart={fullWidth ? 'calc(50% - 50cqw)' : undefined}
      paddingInline={fullWidth ? { base: '4', md: '6', lg: '8' } : undefined}
    >
      {children}
    </Box>
  )
}
