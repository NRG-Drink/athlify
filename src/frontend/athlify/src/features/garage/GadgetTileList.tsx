import { Box, SimpleGrid } from '@chakra-ui/react'
import { GadgetTile } from './GadgetTile'
import type { Gadget } from './garageTypes'

interface GadgetTileListProps {
  items: readonly Gadget[]
  photoVersion: number
  onOpen: (item: Gadget) => void
  onEdit: (item: Gadget) => void
}

export function GadgetTileList({ items, photoVersion, onOpen, onEdit }: GadgetTileListProps) {
  return (
    <SimpleGrid as="ul" role="list" listStyleType="none" columns={{ base: 1, md: 3 }} gap="3">
      {items.map((gadget) => (
        <Box as="li" key={gadget.id} minW="0">
          <GadgetTile
            gadget={gadget}
            photoVersion={photoVersion}
            onOpen={() => onOpen(gadget)}
            onEdit={() => onEdit(gadget)}
          />
        </Box>
      ))}
    </SimpleGrid>
  )
}
