import { Badge } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { statusStyle } from './maintenance'

export function StatusBadge({ status, children }: { status: string; children: ReactNode }) {
  const { token, icon: Icon } = statusStyle(status)

  return (
    <Badge bg={`${token}.subtle`} color={`${token}.fg`} flexShrink="0" _icon={{ boxSize: '3' }}>
      <Icon aria-hidden />
      {children}
    </Badge>
  )
}
