import { Flex, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'

interface ChipGroupProps {
  label: string
  children: ReactNode
}

/** A small label above its toggle buttons, which wrap. */
export function ChipGroup({ label, children }: ChipGroupProps) {
  return (
    <Flex role="group" aria-label={label} align="center" wrap="wrap" gap="1.5">
      <Text textStyle="kicker" color="fg.muted" w="full">
        {label}
      </Text>
      {children}
    </Flex>
  )
}
