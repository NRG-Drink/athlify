import { Box, SimpleGrid } from '@chakra-ui/react'
import { GadgetTile } from './GadgetTile'
import type { Gadget } from './garageTypes'

interface GadgetTileListProps {
  items: readonly Gadget[]
  /** The item a deep link points at. */
  highlightedId: string | null
  scrollToHighlighted: boolean
  onOpen: (item: Gadget) => void
}

export function GadgetTileList({
  items,
  highlightedId,
  scrollToHighlighted,
  onOpen,
}: GadgetTileListProps) {
  return (
    <SimpleGrid as="ul" role="list" listStyleType="none" columns={{ base: 1, md: 3 }} gap="3">
      {items.map((gadget) => (
        <Box as="li" key={gadget.id} minW="0">
          <GadgetTile
            gadget={gadget}
            highlighted={gadget.id === highlightedId}
            scrollTo={scrollToHighlighted && gadget.id === highlightedId}
            onOpen={() => onOpen(gadget)}
          />
        </Box>
      ))}
    </SimpleGrid>
  )
}
