import { Text } from '@chakra-ui/react'
import { useDockedLayout } from '../../../layouts/useDockedLayout'
import { viewKeyAt } from './useViewShortcuts'

interface ViewKeyProps {
  /** The place of the view in the list, from 0. */
  place: number
  /** Whether the number keys are on; off keeps the space, so nothing around it moves. */
  enabled: boolean
}

export function ViewKey({ place, enabled }: ViewKeyProps) {
  const docked = useDockedLayout()
  const digit = viewKeyAt(place)
  if (docked || !digit) return null

  return (
    <Text
      as="span"
      aria-hidden
      fontSize="xs"
      color="fg.muted"
      visibility={enabled ? undefined : 'hidden'}
      data-key={digit}
      _after={{ content: 'attr(data-key)' }}
    />
  )
}
