import { Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuWatch } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { vehicleLabel } from '../../lib/equipment'
import {
  DeactivatedBadge,
  EquipmentActions,
  EquipmentDetails,
  SourceBadge,
} from './EquipmentSummary'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]>

interface GadgetTileProps {
  gadget: Gadget
  onEdit: () => void
  onDelete: () => void
}

export function GadgetTile({ gadget, onEdit, onDelete }: GadgetTileProps) {
  const { t } = useTranslation()
  const name = vehicleLabel(gadget)

  return (
    <Grid
      as="article"
      gap="3"
      p="4"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l2"
    >
      <Flex align="center" gap="3">
        <LuWatch aria-hidden />
        <Stack gap="1" minW="0">
          <Heading as="h3" size="md" overflowWrap="anywhere">
            {name}
          </Heading>
          {gadget.nickname && (
            <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
              {gadget.brand} {gadget.model}
            </Text>
          )}
        </Stack>
      </Flex>
      <Text textStyle="sm" color="fg.muted">
        {t('garage.gadgets.mountedOn', {
          equipment: gadget.vehicles.map(vehicleLabel).join(', ') || t('garage.noEquipment'),
        })}
      </Text>
      <Flex wrap="wrap" align="center" gap="2">
        <DeactivatedBadge date={gadget.deactivationDate} />
        <TagChips tags={gadget.tags} />
        <SourceBadge source={gadget.source} />
      </Flex>
      <EquipmentDetails
        price={gadget.price}
        description={gadget.description}
        purchaseDate={gadget.purchaseDate}
      />
      <EquipmentActions name={name} onEdit={onEdit} onDelete={onDelete} />
    </Grid>
  )
}
