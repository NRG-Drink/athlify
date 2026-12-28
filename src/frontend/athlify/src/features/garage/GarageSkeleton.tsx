import { Box, Flex, SimpleGrid, Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { GarageSection } from './GarageSection'
import { MaintenanceSkeleton } from './MaintenanceSkeleton'
import { PHOTO_RATIOS } from './photoRatio'

/** Enough bicycle cards to reach past the widest row. */
const BIKES = 6

/** A full first page of gadgets, more than the grid is tall. */
const GADGETS = 12

function BicycleCardSkeleton() {
  return (
    <Box bg="bg.panel" borderWidth="1px" borderColor="border" borderRadius="l3">
      <Box m="3" mb="0">
        <Skeleton aspectRatio={PHOTO_RATIOS.wide} borderRadius="l2" />
      </Box>
      <Flex align="center" h="10" px="3" pt="3" boxSizing="content-box">
        <Skeleton h="5" w="60%" />
      </Flex>
      <Stack gap="2" px="3" pb="3">
        <Skeleton h="5" w="45%" />
        <Skeleton h={{ base: '1.6875rem', md: '2.625rem' }} w="55%" />
        <Skeleton h="5" />
      </Stack>
    </Box>
  )
}

export function GarageSkeleton() {
  const { t } = useTranslation()

  return (
    <Stack
      gap={{ base: '6', md: '3' }}
      role="status"
      aria-busy="true"
      aria-label={t('page.loading')}
    >
      <GarageSection id="garage-bicycles-loading" title={t('garage.bicycles.title')}>
        <Flex gap="3" overflow="hidden">
          {Array.from({ length: BIKES }, (_, bike) => (
            <Box key={bike} flex="0 0 auto" w={{ base: '85%', sm: '18rem' }}>
              <BicycleCardSkeleton />
            </Box>
          ))}
        </Flex>
      </GarageSection>
      <GarageSection id="garage-gadgets-loading" title={t('garage.gadgets.title')}>
        <SimpleGrid columns={{ base: 1, md: 3 }} gap="3" maxH="16.5rem" overflow="hidden">
          {Array.from({ length: GADGETS }, (_, gadget) => (
            <Skeleton key={gadget} h="4.25rem" borderRadius="l3" />
          ))}
        </SimpleGrid>
      </GarageSection>
      <GarageSection id="garage-maintenance-loading" title={t('garage.maintenance.title')}>
        <MaintenanceSkeleton />
      </GarageSection>
    </Stack>
  )
}
