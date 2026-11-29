import { Button, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { two } from '../lib/dates'

export interface TimeGridProps {
  legend: string
  values: readonly number[]
  chosen: number | undefined
  onPick: (value: number) => void
}

/** A labelled grid of two-digit buttons; the chosen value is pressed. */
export function TimeGrid({ legend, values, chosen, onPick }: TimeGridProps) {
  return (
    <Stack gap="1" role="group" aria-label={legend}>
      <Text fontSize="xs" color="fg.muted">
        {legend}
      </Text>
      <SimpleGrid columns={6} gap="1">
        {values.map((value) => (
          <Button
            key={value}
            size="xs"
            variant={value === chosen ? 'solid' : 'ghost'}
            aria-pressed={value === chosen}
            fontVariantNumeric="tabular-nums"
            onClick={() => onPick(value)}
          >
            {two(value)}
          </Button>
        ))}
      </SimpleGrid>
    </Stack>
  )
}
