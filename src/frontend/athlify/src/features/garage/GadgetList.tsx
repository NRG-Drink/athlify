import { Stack } from '@chakra-ui/react'
import { GadgetRow } from './GadgetRow'
import type { Gadget } from './garageTypes'

interface GadgetListProps {
  items: readonly Gadget[]
  /** The item a deep link points at. */
  highlightedId?: string | null
  onEdit: (item: Gadget) => void
  onDelete: (item: Gadget) => void
}

export function GadgetList({ items, highlightedId, onEdit, onDelete }: GadgetListProps) {
  return (
    <Stack
      as="ul"
      role="list"
      gap="0"
      listStyleType="none"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
    >
      {items.map((gadget) => (
        <GadgetRow
          key={gadget.id}
          gadget={gadget}
          highlighted={gadget.id === highlightedId}
          onEdit={() => onEdit(gadget)}
          onDelete={() => onDelete(gadget)}
        />
      ))}
    </Stack>
  )
}
