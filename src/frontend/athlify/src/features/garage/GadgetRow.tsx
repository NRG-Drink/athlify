import { Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuWatch } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { brandAndModel, equipmentLabel } from '../../lib/equipment'
import { ActionsMenu } from './ActionsMenu'
import { DeactivatedBadge, EquipmentDetails, SourceBadge } from './EquipmentSummary'
import type { Gadget } from './garageTypes'

interface GadgetRowProps {
  gadget: Gadget
  onEdit: () => void
  onDelete: () => void
}

export function GadgetRow({ gadget, onEdit, onDelete }: GadgetRowProps) {
  const { t } = useTranslation()
  const name = equipmentLabel(gadget)

  return (
    <Stack as="li" gap="2" p="4" borderBottomWidth="1px" borderColor="border">
      <Grid gap="4" alignItems="center" templateColumns="auto minmax(0, 1fr) auto">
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
        <ActionsMenu name={name} onEdit={onEdit} onDelete={onDelete} />
      </Grid>
      <Text textStyle="sm" color="fg.muted">
        {t('garage.gadgets.mountedOn', {
          equipment: gadget.vehicles.map(equipmentLabel).join(', ') || t('garage.noEquipment'),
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
