import { Flex } from '@chakra-ui/react'
import { useCallback, useContext } from 'react'
import { PageActionsContext, type PageActionSlot } from './PageActionsContext'

/** Where the actions of one slot appear. Mount only one target per slot at a time. */
export function PageActionsTarget({ slot }: { slot: PageActionSlot }) {
  const register = useContext(PageActionsContext)?.register
  const ref = useCallback(
    (element: HTMLDivElement | null) => register?.(slot, element),
    [register, slot],
  )

  return (
    <Flex
      ref={ref}
      align="center"
      justify="flex-end"
      wrap="wrap"
      gap="2"
      _empty={{ display: 'none' }}
      css={{ '& > :empty': { display: 'none' } }}
    />
  )
}
