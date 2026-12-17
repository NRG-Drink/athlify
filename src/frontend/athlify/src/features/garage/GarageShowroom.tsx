import { Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { equipmentLabel, isDeactivated } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import { BikeRow } from './BikeRow'
import { GadgetTileList } from './GadgetTileList'
import { GarageSection } from './GarageSection'
import { isGadget, kindOf, type Bike, type EquipmentItem, type Gadget } from './garageTypes'

interface GarageShowroomProps {
  item: EquipmentItem
  bikes: readonly Bike[]
  gadgets: readonly Gadget[]
  photoVersion: number
  /** The details of the item in focus. */
  panel: ReactNode
  /** The maintenance section of the item in focus. */
  maintenance: ReactNode
  onBack: () => void
  onOpen: (id: string) => void
  onEdit: (item: EquipmentItem) => void
  onMount: () => void
}

export function GarageShowroom({
  item,
  bikes,
  gadgets,
  photoVersion,
  panel,
  maintenance,
  onBack,
  onOpen,
  onEdit,
  onMount,
}: GarageShowroomProps) {
  const { t } = useTranslation()
  const today = localDateKey(new Date())
  const kind = kindOf(item)
  const name = equipmentLabel(item)
  const inUse = (other: EquipmentItem) => !isDeactivated(other, today)
  const sectionTitle = {
    bike: t('garage.bicycles.title'),
    gadget: t('garage.gadgets.title'),
  }

  const mountedBikes = () => {
    if (!isGadget(item)) return null
    const mounted = bikes.filter((bike) => item.bikes.some(({ id }) => id === bike.id))
    return (
      <GarageSection
        key="bike"
        id="garage-bicycles-heading"
        title={sectionTitle.bike}
        count={mounted.length}
        add={{
          label: t('garage.showroom.mount.gadget.add'),
          onClick: onMount,
          disabled: bikes.length === 0,
        }}
      >
        {mounted.length > 0 ? (
          <BikeRow
            items={mounted}
            gadgets={gadgets.filter(inUse)}
            photoVersion={photoVersion}
            onOpen={(bike) => onOpen(bike.id)}
            onEdit={onEdit}
          />
        ) : (
          <Text color="fg.muted">{t('garage.showroom.mount.gadget.none', { name })}</Text>
        )}
      </GarageSection>
    )
  }

  const mountedGadgets = () => {
    if (isGadget(item)) return null
    const mounted = gadgets.filter(
      (gadget) => inUse(gadget) && gadget.bikes.some(({ id }) => id === item.id),
    )
    return (
      <GarageSection
        key="gadget"
        id="garage-gadgets-heading"
        title={sectionTitle.gadget}
        count={mounted.length}
        add={{
          label: t('garage.showroom.mount.bike.add'),
          onClick: onMount,
          disabled: gadgets.length === 0,
        }}
      >
        {mounted.length > 0 ? (
          <GadgetTileList
            items={mounted}
            photoVersion={photoVersion}
            onOpen={(gadget) => onOpen(gadget.id)}
            onEdit={onEdit}
          />
        ) : (
          <Text color="fg.muted">{t('garage.showroom.mount.bike.none', { name })}</Text>
        )}
      </GarageSection>
    )
  }

  return (
    <>
      <GarageSection
        key={kind}
        id={`garage-${kind}-focus-heading`}
        title={sectionTitle[kind]}
        divided={false}
        back={{ label: t('garage.showroom.back'), onClick: onBack }}
      >
        {panel}
      </GarageSection>
      {mountedBikes()}
      {mountedGadgets()}
      {maintenance}
    </>
  )
}
