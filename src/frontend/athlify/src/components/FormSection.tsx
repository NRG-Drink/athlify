import { Grid, Heading, Stack } from '@chakra-ui/react'
import { useId, type ReactNode } from 'react'

/** A titled group of fields; from `md` the title sits in a column left of them. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <Grid
      as="section"
      aria-labelledby={id}
      templateColumns={{ base: 'minmax(0, 1fr)', md: '8rem minmax(0, 1fr)' }}
      gapX="4"
      gapY="2"
      py="4"
      borderBottomWidth="1px"
      _first={{ pt: '0' }}
      _last={{ borderBottomWidth: '0', pb: '0' }}
    >
      <Heading id={id} as="h3" textStyle="sm" color="fg.muted">
        {title}
      </Heading>
      <Stack gap="3" minW="0">
        {children}
      </Stack>
    </Grid>
  )
}
