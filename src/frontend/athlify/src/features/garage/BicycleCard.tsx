import { Box, Flex, Stack, Text, VisuallyHidden, chakra } from '@chakra-ui/react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Tooltip } from '../../components/ui/tooltip'
import { LuBike, LuWatch } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { EquipmentPhoto } from './EquipmentPhoto'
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
  const model = bicycle.nickname ? brandAndModel(bicycle) : ''
  const gadgetNames =
    gadgets.length > 0
      ? gadgets.map(equipmentLabel).join(', ')
      : t('garage.bicycles.noMountedGadgets')
  const details = (
    <Stack gap="0">
      <Text>{name}</Text>
      {model && <Text>{model}</Text>}
      <Text>{gadgetNames}</Text>
      <Text fontWeight="semibold">{t('garage.actions.edit')}</Text>
    </Stack>
  )
  const editFromTitle = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as Element
    if (event.currentTarget.contains(target) && !target.closest('button')) onEdit()
  }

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
          <EquipmentPhoto
            kind="bike"
            uid={bicycle.uid}
            hasPhoto={bicycle.hasPhoto}
            photoVersion={photoVersion}
          />
        </chakra.button>
      </Tooltip>
      <Flex
        direction="column"
        flex="1"
        borderRadius="l3"
        cursor="pointer"
        _hover={{ bg: 'bg.subtle' }}
      >
        <Flex
          align="center"
          gap="2"
          h="10"
          px="3"
          pt="3"
          boxSizing="content-box"
          onClick={editFromTitle}
        >
          <Text fontWeight="semibold" fontSize="lg" title={name} maxW="60%" truncate>
            {name}
          </Text>
          <Box flex="1" minW="0">
            <TagChips tags={bicycle.tags} limit={2} align="end" />
          </Box>
        </Flex>
        <Tooltip content={details} openDelay={300}>
          <chakra.button
            type="button"
            onClick={onEdit}
            display="flex"
            flexDirection="column"
            flex="1"
            gap="2"
            px="3"
            pb="3"
            textAlign="start"
            cursor="pointer"
            borderRadius="l3"
          >
            <VisuallyHidden>{name}</VisuallyHidden>
            <Text as="span" textStyle="sm" color="fg.muted" h="1lh" truncate>
              {model}
            </Text>
            <Flex as="span" justify="space-between" align="center" gap="2">
              <Flex as="span" align="baseline" gap="1" whiteSpace="nowrap" minW="0">
                <Text as="span" textStyle="kpi" fontSize="1.5rem" truncate>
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
            <Flex as="span" justify="space-between" align="center" gap="2" h="5">
              <Text as="span" textStyle="sm" color="fg.muted" minW="0" truncate>
                {gadgetNames}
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
    </Flex>
  )
}
