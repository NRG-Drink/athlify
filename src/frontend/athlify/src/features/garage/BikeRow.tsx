import { Box, chakra } from '@chakra-ui/react'
import { useDragToScroll } from '../../hooks/useDragToScroll'
import { BicycleCard } from './BicycleCard'
import type { Bike, Gadget } from './garageTypes'

interface BikeRowProps {
  items: readonly Bike[]
  /** The gadgets in use, from which each card picks its mounted ones. */
  gadgets: readonly Gadget[]
  photoVersion: number
  onOpen: (item: Bike) => void
  onEdit: (item: Bike) => void
}

export function BikeRow({ items, gadgets, photoVersion, onOpen, onEdit }: BikeRowProps) {
  const { dragging, handlers } = useDragToScroll()

  return (
    <chakra.ul
      role="list"
      display="flex"
      listStyleType="none"
      gap="3"
      overflowX="auto"
      position="relative"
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
            onOpen={() => onOpen(bicycle)}
            onEdit={() => onEdit(bicycle)}
          />
        </Box>
      ))}
    </chakra.ul>
  )
}
