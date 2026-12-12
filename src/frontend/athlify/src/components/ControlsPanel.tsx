import { Box, Collapsible, Flex, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { FoldIndicator } from './FoldIndicator'

interface ControlsPanelProps {
  /** Heading of the panel; also the accessible name of its toggle. */
  title: string
  /** Short state shown at the end of the heading row, such as the number of active filters. */
  summary?: string
  /** Controlled open state; leave out to let the panel manage it. */
  open?: boolean
  /** Initial open state of an uncontrolled panel. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: ReactNode
}

export function ControlsPanel({
  title,
  summary,
  open,
  defaultOpen,
  onOpenChange,
  children,
}: ControlsPanelProps) {
  return (
    <Collapsible.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(details) => onOpenChange?.(details.open)}
    >
      <Box
        display="grid"
        bg="bg.panel"
        gap="4"
        borderWidth="1px"
        borderColor="border"
        borderRadius="l3"
        p="4"
      >
        <Collapsible.Trigger
          display="flex"
          flexWrap="wrap"
          justifyContent="space-between"
          alignItems="center"
          gap="2"
          textAlign="start"
          borderRadius="l2"
          focusVisibleRing="outside"
        >
          <Flex as="span" align="center" gap="2">
            <FoldIndicator />
            <Text as="span" textStyle="kicker">
              {title}
            </Text>
          </Flex>
          {summary && (
            <Text as="span" fontSize="sm" color="fg.muted">
              {summary}
            </Text>
          )}
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Box display="grid" gap="4">
            {children}
          </Box>
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}
