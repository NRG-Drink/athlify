import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'

interface ActionLabelProps {
  /** Whether only the icon shows below `xl`; the control then needs an accessible name of its own. */
  collapsible?: boolean
  children: ReactNode
}

/** The text beside the icon of a page action, which gives way to the icon where the row is full. */
export function ActionLabel({ collapsible = true, children }: ActionLabelProps) {
  return (
    <Box as="span" hideBelow={collapsible ? 'xl' : undefined}>
      {children}
    </Box>
  )
}
