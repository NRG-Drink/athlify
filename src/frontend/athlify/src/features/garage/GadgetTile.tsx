import { Flex, Stack, Text, VisuallyHidden, chakra } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { Tooltip } from '../../components/ui/tooltip'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { DeactivatedBadge } from './DeactivatedBadge'
import { EquipmentStatusBadge } from './EquipmentStatusBadge'
import { EquipmentThumbnail } from './EquipmentThumbnail'
import type { Gadget } from './garageTypes'

interface GadgetTileProps {
  gadget: Gadget
  photoVersion: number
  onOpen: () => void
  onEdit: () => void
}

export function GadgetTile({ gadget, photoVersion, onOpen, onEdit }: GadgetTileProps) {
  const { t } = useTranslation()
  const name = equipmentLabel(gadget)
  const subtitle = [
    gadget.nickname ? brandAndModel(gadget) : null,
    gadget.bikes.length > 0
      ? t('garage.gadgets.onBikes', { bikes: gadget.bikes.map(equipmentLabel).join(', ') })
      : null,
  ]
    .filter((part) => part !== null)
    .join(' · ')

  return (
    <Flex
      h="full"
      minH="4.25rem"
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
          data-equipment-id={gadget.id}
          aria-label={t('garage.card.view', { name })}
          display="grid"
          placeItems="center"
          flexShrink="0"
          w={gadget.hasPhoto ? '4.5rem' : '10'}
          m={gadget.hasPhoto ? '1.5' : '2'}
          ms={gadget.hasPhoto ? '2' : undefined}
          me="0"
          cursor="pointer"
          color="fg.muted"
          borderRadius="l2"
          _hover={{ bg: 'bg.subtle', color: 'fg' }}
        >
          <EquipmentThumbnail
            kind="gadget"
            fill
            uid={gadget.uid}
            hasPhoto={gadget.hasPhoto}
            photoVersion={photoVersion}
          />
        </chakra.button>
      </Tooltip>
      <Tooltip content={t('garage.actions.edit')} openDelay={300}>
        <chakra.button
          type="button"
          onClick={onEdit}
          display="flex"
          alignItems="center"
          gap="3"
          flex="1"
          minW="0"
          px="3"
          py="2"
          textAlign="start"
          cursor="pointer"
          borderRadius="l3"
          _hover={{ bg: 'bg.subtle' }}
        >
          <Stack as="span" gap="0" flex="1" minW="0">
            <Text as="span" fontWeight="semibold" truncate>
              {name}
            </Text>
            <Text as="span" textStyle="sm" color="fg.muted" minH="1lh" truncate>
              {subtitle}
            </Text>
            <DeactivatedBadge date={gadget.deactivationDate} />
          </Stack>
          <EquipmentStatusBadge cycles={gadget.maintenanceCycles} />
          <VisuallyHidden>{t('garage.actions.edit')}</VisuallyHidden>
        </chakra.button>
      </Tooltip>
    </Flex>
  )
}
