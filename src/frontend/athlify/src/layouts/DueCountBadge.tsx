import { Badge, type BadgeProps } from '@chakra-ui/react'

interface DueCountBadgeProps extends Omit<BadgeProps, 'variant'> {
  count: number
  /** `pill` sits in a line of text, `counter` on the corner of a button. */
  variant?: 'pill' | 'counter'
}

const variantStyles = {
  pill: {
    px: '1.5',
    bg: 'maintenance.due.subtle',
    color: 'maintenance.due.fg',
    fontWeight: 'semibold',
  },
  counter: {
    justifyContent: 'center',
    h: '4',
    minH: '4',
    minW: '4',
    px: '1',
    borderRadius: 'full',
    bg: 'maintenance.due.fg',
    color: 'maintenance.due.contrast',
    fontSize: '0.6875rem',
    lineHeight: '1',
    fontWeight: 'bold',
    outline: '2px solid',
    outlineColor: 'bg.panel',
  },
} as const

export function DueCountBadge({ count, variant = 'pill', ...placement }: DueCountBadgeProps) {
  return (
    <Badge
      aria-hidden
      flexShrink="0"
      fontVariantNumeric="tabular-nums"
      {...variantStyles[variant]}
      {...placement}
    >
      {count > 99 ? '99+' : count}
    </Badge>
  )
}
