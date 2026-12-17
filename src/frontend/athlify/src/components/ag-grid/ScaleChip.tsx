import { Badge, Box, chakra } from '@chakra-ui/react'

interface ScaleChipProps {
  /** The step, shown next to its emoji. */
  value: number
  /** The step in words, part of the chip's accessible name and its tooltip. */
  label: string
  emoji?: string
  /** Colour of the chip; the number and the emoji carry the value, so colour is only a hint. */
  colorPalette?: string
}

/** Number, emoji and text of a step; the text is hidden where the surrounding column is narrow. */
export function ScaleChip({ value, label, emoji, colorPalette = 'gray' }: ScaleChipProps) {
  return (
    <Box containerType="inline-size" width="full">
      <Badge
        role="img"
        aria-label={`${label} (${value})`}
        title={label}
        colorPalette={colorPalette}
        variant="subtle"
        whiteSpace="nowrap"
      >
        <span aria-hidden>{value}</span>
        {emoji ? <span aria-hidden>{emoji}</span> : null}
        <chakra.span aria-hidden css={{ '@container (max-width: 7.5rem)': { display: 'none' } }}>
          {label}
        </chakra.span>
      </Badge>
    </Box>
  )
}
