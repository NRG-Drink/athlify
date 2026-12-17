import { Box, Collapsible, Flex, Text, useMediaQuery } from '@chakra-ui/react'
import { useState, type ReactNode } from 'react'
import { FoldIndicator } from './FoldIndicator'

/** Asked as a maximum width, so an environment without media queries counts as a wide screen. */
const PHONE_QUERY = '(max-width: 47.99rem)'

export interface ControlsPanelProps {
  /** Heading of the panel, shown inside its toggle. */
  title: string
  /** Short state shown at the end of the heading row while folded, such as the active filters. */
  summary?: string
  /** Open state the user chose; null or left out while they have not, then it starts folded on phones. */
  open?: boolean | null
  onOpenChange?: (open: boolean) => void
  children: ReactNode
}

export function ControlsPanel({
  title,
  summary,
  open,
  onOpenChange,
  children,
}: ControlsPanelProps) {
  const [phone] = useMediaQuery([PHONE_QUERY], { ssr: false })
  const [ownOpen, setOwnOpen] = useState(!phone)
  const expanded = open ?? ownOpen

  return (
    <Collapsible.Root
      open={expanded}
      onOpenChange={(details) => {
        setOwnOpen(details.open)
        onOpenChange?.(details.open)
      }}
    >
      <Box
        display="grid"
        gridTemplateColumns="minmax(0, 1fr)"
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
          {summary && !expanded && (
            <Text as="span" fontSize="sm" color="fg.muted">
              {summary}
            </Text>
          )}
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Box display="grid" gridTemplateColumns="minmax(0, 1fr)" gap="4">
            {children}
          </Box>
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}
