import { Box, Flex, Grid, Skeleton, Stack } from '@chakra-ui/react'

/** More rows than the list is tall, so the box fills it up to its maximum height. */
const ROWS = 8

export function MaintenanceSkeleton() {
  return (
    <Box
      aria-busy="true"
      maxH={{ base: '20rem', md: '25rem' }}
      overflow="hidden"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
    >
      {Array.from({ length: ROWS }, (_, row) => (
        <Grid
          key={row}
          px="4"
          py="2"
          columnGap="5"
          alignItems="center"
          borderBottomWidth="1px"
          borderColor="border"
          templateColumns={{ base: 'minmax(0, 1fr) auto', lg: '15rem minmax(0, 1fr) auto' }}
          templateAreas={{ base: '"who actions" "bar bar"', lg: '"who bar actions"' }}
        >
          <Stack gridArea="who" gap="1" align="flex-start">
            <Skeleton h="1.75rem" w="60%" />
            <Skeleton h="1.5rem" w="40%" />
          </Stack>
          <Box gridArea="bar" py="6">
            <Skeleton h="2.5" />
          </Box>
          <Flex gridArea="actions" gap="1">
            <Skeleton boxSize="10" />
            <Skeleton boxSize="10" />
            <Skeleton boxSize="10" />
          </Flex>
        </Grid>
      ))}
    </Box>
  )
}
