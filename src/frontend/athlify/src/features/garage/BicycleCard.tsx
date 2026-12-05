import { Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { vehicleLabel } from '../../lib/equipment'
import { BicyclePhoto } from './BicyclePhoto'
import {
  DeactivatedBadge,
  EquipmentActions,
  EquipmentDetails,
  SourceBadge,
} from './EquipmentSummary'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

type Vehicle = NonNullable<NonNullable<GaragePageQuery$data['vehicles']['nodes']>[number]>

interface BicycleCardProps {
  bicycle: Vehicle
  photoVersion: number
  onEdit: () => void
  onDelete: () => void
}

export function BicycleCard({ bicycle, photoVersion, onEdit, onDelete }: BicycleCardProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const name = vehicleLabel(bicycle)

  return (
    <Grid
      as="article"
      gap="4"
      p="4"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
    >
      <BicyclePhoto
        uid={bicycle.uid}
        hasPhoto={bicycle.hasPhoto}
        name={name}
        photoVersion={photoVersion}
      />
      <Grid gap="3" templateColumns="minmax(0, 1fr) auto" alignItems="start">
        <Stack gap="1" minW="0">
          <Heading as="h3" size="lg" overflowWrap="anywhere">
            {name}
          </Heading>
          {bicycle.nickname && (
            <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
              {bicycle.brand} {bicycle.model}
            </Text>
          )}
        </Stack>
        <Stack gap="1" align="flex-end">
          <Text textStyle="kicker" color="fg.muted">
            {t('garage.distance.label')}
          </Text>
          <Flex align="baseline" gap="1" whiteSpace="nowrap">
            <Text as="span" textStyle="kpi" fontSize={{ base: '1.5rem', md: '2rem' }}>
              {format.number(bicycle.totalDistance, 1)}
            </Text>
            <Text as="span" color="fg.muted">
              {t('garage.distance.unit')}
            </Text>
          </Flex>
        </Stack>
      </Grid>
      <Flex wrap="wrap" align="center" gap="2">
        <DeactivatedBadge date={bicycle.deactivationDate} />
        <TagChips tags={bicycle.tags} />
        <SourceBadge source={bicycle.source} />
      </Flex>
      <Text textStyle="sm" color="fg.muted">
        {bicycle.purchaseDate
          ? t('garage.purchaseDate', { date: format.date(bicycle.purchaseDate) })
          : t('garage.purchaseDateMissing')}
      </Text>
      <EquipmentDetails price={bicycle.price} description={bicycle.description} />
      <EquipmentActions name={name} onEdit={onEdit} onDelete={onDelete} />
    </Grid>
  )
}
