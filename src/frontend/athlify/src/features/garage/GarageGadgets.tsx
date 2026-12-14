import { Button, Text } from '@chakra-ui/react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus, LuWatch } from 'react-icons/lu'
import { PageEmptyState } from '../../components/Page'
import { GadgetGrid } from './GadgetGrid'
import { GadgetTileList } from './GadgetTileList'
import { GarageSection } from './GarageSection'
import type { Gadget } from './garageTypes'
import { useOutOfServiceView } from './useOutOfServiceView'
import type { GadgetGrid_query$key } from './__generated__/GadgetGrid_query.graphql'

interface GarageGadgetsProps {
  query: GadgetGrid_query$key
  active: readonly Gadget[]
  retired: readonly Gadget[]
  /** The item a deep link points at. */
  linkedId: string | null
  scrollToLinked: boolean
  addRef: Ref<HTMLButtonElement>
  onAdd: () => void
  onOpen: (item: Gadget) => void
  /** Reports how many gadgets the grid has loaded. */
  onLoaded: (count: number) => void
}

export function GarageGadgets({
  query,
  active,
  retired,
  linkedId,
  scrollToLinked,
  addRef,
  onAdd,
  onOpen,
  onLoaded,
}: GarageGadgetsProps) {
  const { t } = useTranslation()
  const [showRetired, toggleRetired] = useOutOfServiceView(
    retired.some((item) => item.id === linkedId) ? linkedId : null,
  )

  const content = () => {
    if (showRetired) {
      return retired.length > 0 ? (
        <GadgetTileList
          items={retired}
          highlightedId={linkedId}
          scrollToHighlighted={scrollToLinked}
          onOpen={onOpen}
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
        highlightedId={linkedId}
        seekHighlighted={active.some((item) => item.id === linkedId)}
        scrollToHighlighted={scrollToLinked}
        onOpen={onOpen}
        onLoaded={onLoaded}
      />
    )
  }

  return (
    <GarageSection
      id="garage-gadgets-heading"
      title={t('garage.gadgets.title')}
      add={{ label: t('garage.gadgets.add'), onClick: onAdd }}
      addRef={addRef}
      outOfService={{
        label: t('garage.gadgets.showRetired'),
        count: retired.length,
        pressed: showRetired,
        onToggle: toggleRetired,
      }}
    >
      {content()}
    </GarageSection>
  )
}
