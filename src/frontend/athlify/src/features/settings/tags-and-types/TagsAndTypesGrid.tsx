import { Grid, type GridProps } from '@chakra-ui/react'

/** The layout of the three lists, shared with their placeholder. */
export const TagsAndTypesGrid = (props: GridProps) => (
  <Grid
    templateColumns={{ base: '1fr', lg: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' }}
    gap="8"
    {...props}
  />
)
