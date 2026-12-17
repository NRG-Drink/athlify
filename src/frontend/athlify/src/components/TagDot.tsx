import { Box } from '@chakra-ui/react'
import { tagColorPalette } from '../lib/tagColors'

/** The colour of a tag as a dot beside its name. */
export function TagDot({ id, color }: { id: string; color?: string | null }) {
  return (
    <Box
      boxSize="3"
      flexShrink={0}
      rounded="full"
      colorPalette={tagColorPalette(id, color)}
      bg="colorPalette.solid"
      aria-hidden
    />
  )
}
