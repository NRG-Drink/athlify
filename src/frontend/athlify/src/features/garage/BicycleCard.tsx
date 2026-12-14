import { Flex, Text, chakra } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuWatch } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { BicyclePhoto } from './BicyclePhoto'
import { DeactivatedBadge } from './DeactivatedBadge'
import { EquipmentStatusBadge } from './EquipmentStatusBadge'
import type { Bike, Gadget } from './garageTypes'
import { useScrollIntoViewWhen } from './useScrollIntoViewWhen'

interface BicycleCardProps {
  bicycle: Bike
  /** The active gadgets mounted on the bicycle. */
  gadgets: readonly Gadget[]
  photoVersion: number
  highlighted: boolean
  scrollTo: boolean
  onOpen: () => void
}

export function BicycleCard({
  bicycle,
  gadgets,
  photoVersion,
  highlighted,
  scrollTo,
  onOpen,
}: BicycleCardProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const ref = useScrollIntoViewWhen<HTMLButtonElement>(scrollTo)
  const name = equipmentLabel(bicycle)

  return (
    <chakra.button
      ref={ref}
      type="button"
      onClick={onOpen}
      data-equipment-id={bicycle.id}
      data-highlighted={highlighted ? '' : undefined}
      display="flex"
      flexDirection="column"
      gap="2"
      w="full"
      h="full"
      p="3"
      textAlign="start"
      cursor="pointer"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
      _hover={{ borderColor: 'border.emphasized' }}
      _highlighted={{
        borderColor: 'colorPalette.solid',
        boxShadow: 'inset 0 0 0 2px var(--chakra-colors-color-palette-solid)',
      }}
    >
      <BicyclePhoto uid={bicycle.uid} hasPhoto={bicycle.hasPhoto} photoVersion={photoVersion} />
      <Flex as="span" justify="space-between" align="flex-start" gap="2">
        <Text as="span" fontWeight="semibold" fontSize="lg" overflowWrap="anywhere" minW="0">
          {name}
        </Text>
        <Flex as="span" wrap="wrap" justify="flex-end" gap="1">
          <TagChips tags={bicycle.tags} />
        </Flex>
      </Flex>
      {bicycle.nickname && (
        <Text as="span" textStyle="sm" color="fg.muted" overflowWrap="anywhere">
          {brandAndModel(bicycle)}
        </Text>
      )}
      <Flex as="span" justify="space-between" align="center" gap="2" wrap="wrap">
        <Flex as="span" align="baseline" gap="1" whiteSpace="nowrap">
          <Text as="span" textStyle="kpi" fontSize="1.5rem">
            {format.number(bicycle.totalDistance, 1)}
          </Text>
          <Text as="span" color="fg.muted">
            {t('garage.distance.unit')}
          </Text>
        </Flex>
        <EquipmentStatusBadge
          cycles={bicycle.maintenanceCycles}
          icon={LuBike}
          prefix={t('garage.bicycles.statusPrefix')}
        />
      </Flex>
      <Flex as="span" justify="space-between" align="center" gap="2">
        <Text as="span" textStyle="sm" color="fg.muted" minW="0" truncate>
          {gadgets.length > 0
            ? gadgets.map(equipmentLabel).join(', ')
            : t('garage.bicycles.noMountedGadgets')}
        </Text>
        <EquipmentStatusBadge
          cycles={gadgets.flatMap((gadget) => gadget.maintenanceCycles)}
          icon={LuWatch}
          prefix={t('garage.gadgets.statusPrefix')}
        />
      </Flex>
      <DeactivatedBadge date={bicycle.deactivationDate} />
    </chakra.button>
  )
}
