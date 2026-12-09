import { Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { ActionsMenu } from './ActionsMenu'
import { BicyclePhoto } from './BicyclePhoto'
import { EquipmentStatusBadge } from './EquipmentStatusBadge'
import { DeactivatedBadge, EquipmentDetails, SourceBadge } from './EquipmentSummary'
import type { Gadget, Bike } from './garageTypes'

interface BicycleCardProps {
  bicycle: Bike
  /** The active gadgets mounted on the bicycle. */
  gadgets: readonly Gadget[]
  photoVersion: number
  highlighted?: boolean
  onEdit: () => void
  onDelete: () => void
}

export function BicycleCard({
  bicycle,
  gadgets,
  photoVersion,
  highlighted,
  onEdit,
  onDelete,
}: BicycleCardProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const name = equipmentLabel(bicycle)

  return (
    <Grid
      as="article"
      data-equipment-id={bicycle.id}
      data-highlighted={highlighted ? '' : undefined}
      gap="4"
      p="4"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
      _highlighted={{
        borderColor: 'colorPalette.solid',
        boxShadow: '0 0 0 2px var(--chakra-colors-color-palette-solid)',
      }}
    >
      <BicyclePhoto
        uid={bicycle.uid}
        hasPhoto={bicycle.hasPhoto}
        name={name}
        photoVersion={photoVersion}
      />
      <Flex justify="space-between" align="flex-start" gap="2">
        <Stack gap="1" minW="0">
          <Heading as="h3" size="lg" overflowWrap="anywhere">
            {name}
          </Heading>
          {bicycle.nickname && (
            <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
              {brandAndModel(bicycle)}
            </Text>
          )}
        </Stack>
        <ActionsMenu name={name} onEdit={onEdit} onDelete={onDelete} />
      </Flex>
      <Flex justify="space-between" align="flex-end" gap="4" wrap="wrap">
        <Stack gap="1">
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
        <EquipmentStatusBadge cycles={bicycle.maintenanceCycles} />
      </Flex>
      <Flex wrap="wrap" align="center" gap="2">
        <DeactivatedBadge date={bicycle.deactivationDate} />
        <TagChips tags={bicycle.tags} />
        <SourceBadge source={bicycle.source} />
      </Flex>
      <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
        {gadgets.length > 0
          ? t('garage.bicycles.mountedGadgets', { gadgets: gadgets.map(equipmentLabel).join(', ') })
          : t('garage.bicycles.noMountedGadgets')}
      </Text>
      <Text textStyle="sm" color="fg.muted">
        {bicycle.purchaseDate
          ? t('garage.purchaseDate', { date: format.date(bicycle.purchaseDate) })
          : t('garage.purchaseDateMissing')}
      </Text>
      <EquipmentDetails price={bicycle.price} description={bicycle.description} />
    </Grid>
  )
}
