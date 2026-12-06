import { Box, type BoxProps } from '@chakra-ui/react'
import { StatusBadge } from '../features/garage/StatusBadge'

interface DueCountBadgeProps extends BoxProps {
  count: number
}

export function DueCountBadge({ count, ...placement }: DueCountBadgeProps) {
  return (
    <Box
      as="span"
      aria-hidden
      display="inline-flex"
      fontVariantNumeric="tabular-nums"
      {...placement}
    >
      <StatusBadge status="DUE">{count > 99 ? '99+' : count}</StatusBadge>
    </Box>
  )
}
