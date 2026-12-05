import { SimpleGrid } from '@chakra-ui/react'
import { BicycleCard } from './BicycleCard'
import type { Gadget, Vehicle } from './garageTypes'

interface BicycleGridProps {
  items: readonly Vehicle[]
  /** The gadgets in use, from which each card picks its mounted ones. */
  gadgets: readonly Gadget[]
  photoVersion: number
  onEdit: (item: Vehicle) => void
  onDelete: (item: Vehicle) => void
}

export function BicycleGrid({ items, gadgets, photoVersion, onEdit, onDelete }: BicycleGridProps) {
  return (
    <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4" alignItems="start">
      {items.map((bicycle) => (
        <BicycleCard
          key={bicycle.id}
          bicycle={bicycle}
          gadgets={gadgets.filter((gadget) =>
            gadget.vehicles.some((vehicle) => vehicle.id === bicycle.id),
          )}
          photoVersion={photoVersion}
          onEdit={() => onEdit(bicycle)}
          onDelete={() => onDelete(bicycle)}
        />
      ))}
    </SimpleGrid>
  )
}
