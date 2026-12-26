import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'

interface ActionLabelProps {
  /** Whether only the icon shows below `xl`; the control then needs an accessible name of its own. */
  collapsible?: boolean
  children: ReactNode
}

export function ActionLabel({ collapsible = true, children }: ActionLabelProps) {
  return (
    <Box as="span" hideBelow={collapsible ? 'xl' : undefined}>
      {children}
    </Box>
  )
}
