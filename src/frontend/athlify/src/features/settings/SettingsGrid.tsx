import { Grid, type GridProps } from '@chakra-ui/react'

/** The two-column layout of the forms; the skeleton shares it so the page does not jump. */
export const SettingsGrid = (props: GridProps) => (
  <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap="8" {...props} />
)
