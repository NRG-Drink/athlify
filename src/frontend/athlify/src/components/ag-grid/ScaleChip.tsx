import { Badge } from '@chakra-ui/react'

interface ScaleChipProps {
  /** The step, shown next to its emoji. */
  value: number
  /** The step in words, the chip's accessible name and tooltip. */
  label: string
  emoji?: string
  /** Colour of the chip; the number and the emoji carry the value, so colour is only a hint. */
  colorPalette?: string
}

export function ScaleChip({ value, label, emoji, colorPalette = 'gray' }: ScaleChipProps) {
  return (
    <Badge
      role="img"
      aria-label={`${label} (${value})`}
      title={label}
      colorPalette={colorPalette}
      variant="subtle"
      whiteSpace="nowrap"
    >
      {emoji ? <span aria-hidden>{emoji}</span> : null}
      <span aria-hidden>{value}</span>
    </Badge>
  )
}
