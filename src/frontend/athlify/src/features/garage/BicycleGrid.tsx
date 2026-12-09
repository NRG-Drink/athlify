import { SimpleGrid } from '@chakra-ui/react'
import { BicycleCard } from './BicycleCard'
import type { Gadget, Bike } from './garageTypes'

interface BicycleGridProps {
  items: readonly Bike[]
  /** The gadgets in use, from which each card picks its mounted ones. */
  gadgets: readonly Gadget[]
  photoVersion: number
  /** The item a deep link points at. */
  highlightedId?: string | null
  onEdit: (item: Bike) => void
  onDelete: (item: Bike) => void
}

export function BicycleGrid({
  items,
  gadgets,
  photoVersion,
  highlightedId,
  onEdit,
  onDelete,
}: BicycleGridProps) {
  return (
    <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4" alignItems="start">
      {items.map((bicycle) => (
        <BicycleCard
          key={bicycle.id}
          bicycle={bicycle}
          gadgets={gadgets.filter((gadget) => gadget.bikes.some((bike) => bike.id === bicycle.id))}
          photoVersion={photoVersion}
          highlighted={bicycle.id === highlightedId}
          onEdit={() => onEdit(bicycle)}
          onDelete={() => onDelete(bicycle)}
        />
      ))}
    </SimpleGrid>
  )
}
