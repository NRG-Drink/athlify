import { Box, chakra } from '@chakra-ui/react'
import { useDragToScroll } from '../../hooks/useDragToScroll'
import { BicycleCard } from './BicycleCard'
import type { Bike, Gadget } from './garageTypes'

interface BikeRowProps {
  items: readonly Bike[]
  /** The gadgets in use, from which each card picks its mounted ones. */
  gadgets: readonly Gadget[]
  photoVersion: number
  /** The item a deep link points at. */
  highlightedId: string | null
  scrollToHighlighted: boolean
  onOpen: (item: Bike) => void
}

export function BikeRow({
  items,
  gadgets,
  photoVersion,
  highlightedId,
  scrollToHighlighted,
  onOpen,
}: BikeRowProps) {
  const { dragging, handlers } = useDragToScroll()

  return (
    <chakra.ul
      role="list"
      display="flex"
      listStyleType="none"
      gap="3"
      overflowX="auto"
      userSelect="none"
      cursor={dragging ? 'grabbing' : undefined}
      p="0.5"
      m="-0.5"
      css={{
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--chakra-colors-border-emphasized) transparent',
        ...(dragging && { '& *': { cursor: 'grabbing' } }),
      }}
      {...handlers}
    >
      {items.map((bicycle) => (
        <Box as="li" key={bicycle.id} flex="0 0 auto" w={{ base: '85%', sm: '18rem' }}>
          <BicycleCard
            bicycle={bicycle}
            gadgets={gadgets.filter((gadget) =>
              gadget.bikes.some((bike) => bike.id === bicycle.id),
            )}
            photoVersion={photoVersion}
            highlighted={bicycle.id === highlightedId}
            scrollTo={scrollToHighlighted && bicycle.id === highlightedId}
            onOpen={() => onOpen(bicycle)}
          />
        </Box>
      ))}
    </chakra.ul>
  )
}
