import { Stack, Text, chakra } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuWatch } from 'react-icons/lu'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { DeactivatedBadge } from './DeactivatedBadge'
import { EquipmentStatusBadge } from './EquipmentStatusBadge'
import type { Gadget } from './garageTypes'
import { useScrollIntoViewWhen } from './useScrollIntoViewWhen'

interface GadgetTileProps {
  gadget: Gadget
  highlighted: boolean
  scrollTo: boolean
  onOpen: () => void
}

export function GadgetTile({ gadget, highlighted, scrollTo, onOpen }: GadgetTileProps) {
  const { t } = useTranslation()
  const ref = useScrollIntoViewWhen<HTMLButtonElement>(scrollTo)
  const subtitle = [
    gadget.nickname ? brandAndModel(gadget) : null,
    gadget.bikes.length > 0
      ? t('garage.gadgets.onBikes', { bikes: gadget.bikes.map(equipmentLabel).join(', ') })
      : null,
  ]
    .filter((part) => part !== null)
    .join(' · ')

  return (
    <chakra.button
      ref={ref}
      type="button"
      onClick={onOpen}
      data-equipment-id={gadget.id}
      data-highlighted={highlighted ? '' : undefined}
      display="flex"
      alignItems="center"
      gap="3"
      w="full"
      h="full"
      minH="16"
      px="3"
      py="2"
      textAlign="start"
      cursor="pointer"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
      _hover={{ borderColor: 'border.emphasized' }}
      _highlighted={{
        borderColor: 'colorPalette.solid',
        bg: 'colorPalette.subtle',
      }}
    >
      <LuWatch aria-hidden />
      <Stack as="span" gap="0" flex="1" minW="0">
        <Text as="span" fontWeight="semibold" truncate>
          {equipmentLabel(gadget)}
        </Text>
        {subtitle && (
          <Text as="span" textStyle="sm" color="fg.muted" truncate>
            {subtitle}
          </Text>
        )}
        <DeactivatedBadge date={gadget.deactivationDate} />
      </Stack>
      <EquipmentStatusBadge cycles={gadget.maintenanceCycles} />
    </chakra.button>
  )
}
