import { Button, Text } from '@chakra-ui/react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus, LuWatch } from 'react-icons/lu'
import { PageEmptyState } from '../../components/Page'
import { GadgetGrid } from './GadgetGrid'
import { GadgetTileList } from './GadgetTileList'
import { GarageSection } from './GarageSection'
import type { Gadget } from './garageTypes'
import type { GadgetGrid_query$key } from './__generated__/GadgetGrid_query.graphql'

interface GarageGadgetsProps {
  query: GadgetGrid_query$key
  photoVersion: number
  active: readonly Gadget[]
  retired: readonly Gadget[]
  showRetired: boolean
  onToggleRetired: () => void
  addRef: Ref<HTMLButtonElement>
  onAdd: () => void
  onOpen: (item: Gadget) => void
  onEdit: (item: Gadget) => void
  /** Reports how many gadgets the grid has loaded. */
  onLoaded: (count: number) => void
}

export function GarageGadgets({
  query,
  photoVersion,
  active,
  retired,
  showRetired,
  onToggleRetired,
  addRef,
  onAdd,
  onOpen,
  onEdit,
  onLoaded,
}: GarageGadgetsProps) {
  const { t } = useTranslation()
  const content = () => {
    if (showRetired) {
      return retired.length > 0 ? (
        <GadgetTileList
          items={retired}
          photoVersion={photoVersion}
          onOpen={onOpen}
          onEdit={onEdit}
        />
      ) : (
        <Text color="fg.muted">{t('garage.gadgets.noneRetired')}</Text>
      )
    }
    if (active.length === 0) {
      return (
        <PageEmptyState
          icon={LuWatch}
          title={t('garage.gadgets.emptyTitle')}
          message={t('garage.gadgets.emptyMessage')}
          action={
            <Button onClick={onAdd}>
              <LuPlus aria-hidden />
              {t('garage.gadgets.add')}
            </Button>
          }
        />
      )
    }
    return (
      <GadgetGrid
        query={query}
        photoVersion={photoVersion}
        onOpen={onOpen}
        onEdit={onEdit}
        onLoaded={onLoaded}
      />
    )
  }

  return (
    <GarageSection
      id="garage-gadgets-heading"
      title={t('garage.gadgets.title')}
      count={(showRetired ? retired : active).length}
      add={{ label: t('garage.gadgets.add'), onClick: onAdd }}
      addRef={addRef}
      outOfService={{
        label: t('garage.gadgets.showRetired'),
        count: retired.length,
        pressed: showRetired,
        onToggle: onToggleRetired,
      }}
    >
      {content()}
    </GarageSection>
  )
}
