import { Box, Button, Flex, Spinner, Text } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { graphql, usePaginationFragment } from 'react-relay'
import { useLoadMoreOnScroll } from '../../hooks/useLoadMoreOnScroll'
import { GadgetTileList } from './GadgetTileList'
import { withEquipmentFields } from './garageEquipmentFields'
import type { Gadget } from './garageTypes'
import type { GadgetGridPaginationQuery } from './__generated__/GadgetGridPaginationQuery.graphql'
import type { GadgetGrid_query$key } from './__generated__/GadgetGrid_query.graphql'

export const GADGET_PAGE_SIZE = 12

const gridFragment = graphql`
  fragment GadgetGrid_query on Query
  @refetchable(queryName: "GadgetGridPaginationQuery")
  @argumentDefinitions(
    count: { type: "Int!" }
    cursor: { type: "String" }
    today: { type: "LocalDate!" }
  ) {
    activeGadgets: gadgets(
      first: $count
      after: $cursor
      where: { or: [{ deactivationDate: { eq: null } }, { deactivationDate: { gt: $today } }] }
    ) @connection(key: "GadgetGrid_activeGadgets") {
      edges {
        node {
          ...garageEquipmentFields_item
          totalDistance
          bikes {
            id
            nickname
            brand
            model
          }
        }
      }
    }
  }
`

interface GadgetGridProps {
  query: GadgetGrid_query$key
  /** The item a deep link points at. */
  highlightedId: string | null
  /** The linked gadget is in use, so the grid loads pages until it shows it. */
  seekHighlighted: boolean
  scrollToHighlighted: boolean
  onOpen: (item: Gadget) => void
  onLoaded: (count: number) => void
}

export function GadgetGrid({
  query,
  highlightedId,
  seekHighlighted,
  scrollToHighlighted,
  onOpen,
  onLoaded,
}: GadgetGridProps) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  const { data, loadNext, hasNext, isLoadingNext } = usePaginationFragment<
    GadgetGridPaginationQuery,
    GadgetGrid_query$key
  >(gridFragment, query)
  const items = (data.activeGadgets.edges ?? []).map((edge) => withEquipmentFields(edge.node))

  const loadMore = () => {
    if (isLoadingNext) return
    loadNext(GADGET_PAGE_SIZE, { onComplete: (error) => setFailed(error !== null) })
  }
  const canLoad = hasNext && !isLoadingNext && !failed
  const seeking = seekHighlighted && !items.some((item) => item.id === highlightedId)
  const { box, end } = useLoadMoreOnScroll(canLoad, items.length, loadMore, seeking)
  const retry = () => {
    setFailed(false)
    loadMore()
  }

  useEffect(() => {
    onLoaded(items.length)
  }, [items.length, onLoaded])

  return (
    <Box ref={box} maxH="13.5rem" overflowY="auto">
      <GadgetTileList
        items={items}
        highlightedId={highlightedId}
        scrollToHighlighted={scrollToHighlighted}
        onOpen={onOpen}
      />
      <Box ref={end} h="1px" />
      {isLoadingNext && (
        <Flex role="status" justify="center" align="center" gap="2" py="2">
          <Spinner size="sm" />
          <Text textStyle="sm" color="fg.muted">
            {t('garage.gadgets.loadingMore')}
          </Text>
        </Flex>
      )}
      {failed && (
        <Flex role="alert" justify="center" align="center" gap="3" py="2">
          <Text textStyle="sm">{t('garage.gadgets.loadMoreFailed')}</Text>
          <Button size="sm" variant="outline" onClick={retry}>
            {t('page.retry')}
          </Button>
        </Flex>
      )}
    </Box>
  )
}
