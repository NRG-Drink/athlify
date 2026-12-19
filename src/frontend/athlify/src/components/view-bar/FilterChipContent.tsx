import { Box, Button, Stack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { LuRotateCcw } from 'react-icons/lu'

interface FilterChipContentProps {
  resetLabel: string
  onReset: () => void
  children: ReactNode
}

/** The contents of a filter chip: the filters, which scroll, above the reset button. */
export function FilterChipContent({ resetLabel, onReset, children }: FilterChipContentProps) {
  return (
    <Stack gap="3">
      <Box maxH="min(28rem, 55dvh)" overflowY="auto" mx="-1" px="1">
        <Stack gap="3">{children}</Stack>
      </Box>
      <Button size="sm" variant="outline" alignSelf="start" onClick={onReset}>
        <LuRotateCcw aria-hidden />
        {resetLabel}
      </Button>
    </Stack>
  )
}
