import { Button, Stack, Text } from '@chakra-ui/react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuPlus } from 'react-icons/lu'
import { PageEmptyState } from '../../components/Page'
import { BikeRow } from './BikeRow'
import { GarageSection } from './GarageSection'
import type { Bike, Gadget } from './garageTypes'
import { useOutOfServiceView } from './useOutOfServiceView'

interface GarageBikesProps {
  active: readonly Bike[]
  retired: readonly Bike[]
  /** The gadgets in use. */
  gadgets: readonly Gadget[]
  photoVersion: number
  /** The item a deep link points at. */
  linkedId: string | null
  scrollToLinked: boolean
  /** The server has more bikes than the page loaded. */
  hasMore: boolean
  addRef: Ref<HTMLButtonElement>
  onAdd: () => void
  onOpen: (item: Bike) => void
}

export function GarageBikes({
  active,
  retired,
  gadgets,
  photoVersion,
  linkedId,
  scrollToLinked,
  hasMore,
  addRef,
  onAdd,
  onOpen,
}: GarageBikesProps) {
  const { t } = useTranslation()
  const [showRetired, toggleRetired] = useOutOfServiceView(
    retired.some((item) => item.id === linkedId) ? linkedId : null,
  )
  const items = showRetired ? retired : active

  return (
    <GarageSection
      id="garage-bicycles-heading"
      title={t('garage.bicycles.title')}
      add={{ label: t('garage.bicycles.add'), onClick: onAdd }}
      addRef={addRef}
      outOfService={{
        label: t('garage.bicycles.showRetired'),
        count: retired.length,
        pressed: showRetired,
        onToggle: toggleRetired,
      }}
    >
      <Stack gap="3">
        {items.length > 0 ? (
          <BikeRow
            items={items}
            gadgets={gadgets}
            photoVersion={photoVersion}
            highlightedId={linkedId}
            scrollToHighlighted={scrollToLinked}
            onOpen={onOpen}
          />
        ) : showRetired ? (
          <Text color="fg.muted">{t('garage.bicycles.noneRetired')}</Text>
        ) : (
          <PageEmptyState
            icon={LuBike}
            title={t('garage.bicycles.emptyTitle')}
            message={t('garage.bicycles.emptyMessage')}
            action={
              <Button onClick={onAdd}>
                <LuPlus aria-hidden />
                {t('garage.bicycles.add')}
              </Button>
            }
          />
        )}
        {hasMore && (
          <Text textStyle="sm" color="fg.muted">
            {t('garage.moreAvailable', { shown: active.length + retired.length })}
          </Text>
        )}
      </Stack>
    </GarageSection>
  )
}
