import { Badge, VisuallyHidden } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import type { IconType } from 'react-icons'
import { statusStyle } from './maintenance'

interface StatusBadgeProps {
  status: string
  /** Replaces the icon of the status, where the icon says what the status belongs to. */
  icon?: IconType
  /** Read by screen readers before the status text. */
  prefix?: string
  children: ReactNode
}

export function StatusBadge({ status, icon, prefix, children }: StatusBadgeProps) {
  const { token, icon: statusIcon } = statusStyle(status)
  const Icon = icon ?? statusIcon

  return (
    <Badge bg={`${token}.subtle`} color={`${token}.fg`} flexShrink="0" _icon={{ boxSize: '3' }}>
      <Icon aria-hidden />
      {prefix && <VisuallyHidden>{prefix} </VisuallyHidden>}
      {children}
    </Badge>
  )
}
