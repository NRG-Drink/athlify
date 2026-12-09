import { Box, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuWatch } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { ActionsMenu } from './ActionsMenu'
import { EquipmentStatusBadge } from './EquipmentStatusBadge'
import { DeactivatedBadge, EquipmentDetails, SourceBadge } from './EquipmentSummary'
import type { Gadget } from './garageTypes'

interface GadgetRowProps {
  gadget: Gadget
  highlighted?: boolean
  onEdit: () => void
  onDelete: () => void
}

export function GadgetRow({ gadget, highlighted, onEdit, onDelete }: GadgetRowProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const name = equipmentLabel(gadget)
  const countsAllRides = gadget.bikes.length > 0 && !gadget.purchaseDate

  return (
    <Stack
      as="li"
      data-equipment-id={gadget.id}
      data-highlighted={highlighted ? '' : undefined}
      gap="2"
      p="4"
      borderBottomWidth="1px"
      borderColor="border"
      _highlighted={{ bg: 'colorPalette.subtle' }}
    >
      <Grid
        gap="4"
        alignItems="center"
        templateColumns={{
          base: 'auto minmax(0, 1fr) auto',
          md: 'auto minmax(0, 1fr) 12rem 10rem auto',
        }}
      >
        <LuWatch aria-hidden />
        <Stack gap="1" minW="0">
          <Heading as="h3" size="md" overflowWrap="anywhere">
            {name}
          </Heading>
          {gadget.nickname && (
            <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
              {brandAndModel(gadget)}
            </Text>
          )}
        </Stack>
        <Flex
          display={{ base: 'flex', md: 'contents' }}
          gridColumn="2 / -1"
          gridRow="2"
          wrap="wrap"
          align="center"
          gap="4"
        >
          <Stack gap="1" align={{ base: 'flex-start', md: 'flex-end' }}>
            <Flex align="baseline" gap="2" whiteSpace="nowrap">
              <Text as="span" textStyle="kicker" color="fg.muted">
                {t('garage.distance.label')}
              </Text>
              <Text as="span" textStyle="kpi" fontSize="1.5rem">
                {format.number(gadget.totalDistance, 1)}
              </Text>
              <Text as="span" color="fg.muted">
                {t('garage.distance.unit')}
              </Text>
            </Flex>
            {countsAllRides && (
              <Text textStyle="sm" color="fg.muted" textAlign={{ base: 'start', md: 'end' }}>
                {t('garage.gadgets.allRidesWithoutPurchaseDate')}
              </Text>
            )}
          </Stack>
          <Box>
            <EquipmentStatusBadge cycles={gadget.maintenanceCycles} />
          </Box>
        </Flex>
        <ActionsMenu name={name} onEdit={onEdit} onDelete={onDelete} />
      </Grid>
      <Text textStyle="sm" color="fg.muted">
        {t('garage.gadgets.mountedOn', {
          equipment: gadget.bikes.map(equipmentLabel).join(', ') || t('garage.noEquipment'),
        })}
      </Text>
      <Flex wrap="wrap" align="center" gap="2">
        <DeactivatedBadge date={gadget.deactivationDate} />
        <TagChips tags={gadget.tags} />
        <SourceBadge source={gadget.source} />
      </Flex>
      <Flex justify="flex-start">
        <EquipmentDetails
          price={gadget.price}
          description={gadget.description}
          purchaseDate={gadget.purchaseDate}
        />
      </Flex>
    </Stack>
  )
}
