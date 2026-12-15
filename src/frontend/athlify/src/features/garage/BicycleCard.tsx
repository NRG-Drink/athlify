import { Flex, Stack, Text, VisuallyHidden, chakra } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { Tooltip } from '../../components/ui/tooltip'
import { LuBike, LuWatch } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { BicyclePhoto } from './BicyclePhoto'
import { DeactivatedBadge } from './DeactivatedBadge'
import { EquipmentStatusBadge } from './EquipmentStatusBadge'
import type { Bike, Gadget } from './garageTypes'

interface BicycleCardProps {
  bicycle: Bike
  /** The active gadgets mounted on the bicycle. */
  gadgets: readonly Gadget[]
  photoVersion: number
  onOpen: () => void
  onEdit: () => void
}

export function BicycleCard({ bicycle, gadgets, photoVersion, onOpen, onEdit }: BicycleCardProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const name = equipmentLabel(bicycle)

  return (
    <Flex
      direction="column"
      h="full"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
      _hover={{ borderColor: 'border.emphasized' }}
    >
      <Tooltip content={t('garage.card.showroom')} openDelay={300}>
        <chakra.button
          type="button"
          onClick={onOpen}
          data-equipment-id={bicycle.id}
          aria-label={t('garage.card.view', { name })}
          display="block"
          m="3"
          mb="0"
          cursor="pointer"
          borderRadius="l2"
          _hover={{ opacity: 0.9 }}
        >
          <BicyclePhoto uid={bicycle.uid} hasPhoto={bicycle.hasPhoto} photoVersion={photoVersion} />
        </chakra.button>
      </Tooltip>
      <Tooltip content={t('garage.actions.edit')} openDelay={300}>
        <chakra.button
          type="button"
          onClick={onEdit}
          display="flex"
          flexDirection="column"
          flex="1"
          gap="2"
          p="3"
          textAlign="start"
          cursor="pointer"
          borderRadius="l3"
          _hover={{ bg: 'bg.subtle' }}
        >
          <Stack as="span" gap="0">
            <Flex as="span" justify="space-between" align="flex-start" gap="2">
              <Text as="span" fontWeight="semibold" fontSize="lg" overflowWrap="anywhere" minW="0">
                {name}
              </Text>
              <Flex as="span" wrap="wrap" justify="flex-end" gap="1">
                <TagChips tags={bicycle.tags} />
              </Flex>
            </Flex>
            <Text as="span" textStyle="sm" color="fg.muted" overflowWrap="anywhere" minH="1lh">
              {bicycle.nickname && brandAndModel(bicycle)}
            </Text>
          </Stack>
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
          <VisuallyHidden>{t('garage.actions.edit')}</VisuallyHidden>
        </chakra.button>
      </Tooltip>
    </Flex>
  )
}
