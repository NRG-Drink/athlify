import { SimpleGrid } from '@chakra-ui/react'
import { BicycleCard } from './BicycleCard'
import type { Vehicle } from './garageTypes'

interface BicycleGridProps {
  items: readonly Vehicle[]
  photoVersion: number
  onEdit: (item: Vehicle) => void
  onDelete: (item: Vehicle) => void
}

export function BicycleGrid({ items, photoVersion, onEdit, onDelete }: BicycleGridProps) {
  return (
    <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4" alignItems="start">
      {items.map((bicycle) => (
        <BicycleCard
          key={bicycle.id}
          bicycle={bicycle}
          photoVersion={photoVersion}
          onEdit={() => onEdit(bicycle)}
          onDelete={() => onDelete(bicycle)}
        />
      ))}
    </SimpleGrid>
  )
}
