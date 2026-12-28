import { Box, Button, Flex, Spinner, Stack, Text } from '@chakra-ui/react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { graphql, useLazyLoadQuery, usePaginationFragment } from 'react-relay'
import { useLoadMoreOnScroll } from '../../hooks/useLoadMoreOnScroll'
import { useRefetchOnFocus } from '../../relay/useRefetchOnFocus'
import { MaintenanceRow, type MaintenanceActions } from './MaintenanceRow'
import { MAX_PAGE_SIZE, type MaintenanceFilter } from './garageTypes'
import type { MaintenanceListPaginationQuery } from './__generated__/MaintenanceListPaginationQuery.graphql'
import type { MaintenanceListQuery } from './__generated__/MaintenanceListQuery.graphql'
import type { MaintenanceList_query$key } from './__generated__/MaintenanceList_query.graphql'

export const MAINTENANCE_PAGE_SIZE = 20

const listQuery = graphql`
  query MaintenanceListQuery(
    $count: Int!
    $status: [MaintenanceStatus!]
    $bike: ID
    $gadget: ID
    $includeRelated: Boolean!
  ) {
    ...MaintenanceList_query
      @arguments(
        count: $count
        status: $status
        bike: $bike
        gadget: $gadget
        includeRelated: $includeRelated
      )
  }
`

const listFragment = graphql`
  fragment MaintenanceList_query on Query
  @refetchable(queryName: "MaintenanceListPaginationQuery")
  @argumentDefinitions(
    count: { type: "Int!" }
    cursor: { type: "String" }
    status: { type: "[MaintenanceStatus!]" }
    bike: { type: "ID" }
    gadget: { type: "ID" }
    includeRelated: { type: "Boolean!" }
  ) {
    maintenanceCycles(
      first: $count
      after: $cursor
      status: $status
      bike: $bike
      gadget: $gadget
      includeRelated: $includeRelated
    ) @connection(key: "MaintenanceList_maintenanceCycles") {
      totalCount
      edges {
        node {
          id
          name
          intervalDistance
          intervalDays
          lastServiceDate
          description
          distanceSinceService
          daysSinceService
          status
          bike {
            id
            brand
            model
            nickname
            purchaseDate
          }
          gadget {
            id
            brand
            model
            nickname
            purchaseDate
          }
        }
      }
    }
  }
`

interface MaintenanceCyclesProps extends MaintenanceActions {
  /** Shown when no interval matches. */
  empty: ReactNode
  onLoaded: (count: number) => void
  /** Reports how many intervals match, loaded or not. */
  onTotal: (total: number) => void
}

interface FetchedMaintenanceListProps extends MaintenanceCyclesProps {
  filter: MaintenanceFilter
  /** How many intervals to ask for at once, so a reload keeps what was scrolled to. */
  count: number
  fetchKey: number
}

interface MaintenanceListProps extends FetchedMaintenanceListProps {
  /** The list as the page query loaded it; without it the list sends its own query. */
  loaded?: MaintenanceList_query$key
}

export function MaintenanceList({
  loaded,
  filter,
  count,
  fetchKey,
  ...props
}: MaintenanceListProps) {
  return loaded ? (
    <MaintenanceCycles query={loaded} {...props} />
  ) : (
    <FetchedMaintenanceList filter={filter} count={count} fetchKey={fetchKey} {...props} />
  )
}

function FetchedMaintenanceList({
  filter,
  count,
  fetchKey,
  onLoaded,
  ...props
}: FetchedMaintenanceListProps) {
  const query = useLazyLoadQuery<MaintenanceListQuery>(
    listQuery,
    { ...filter, count },
    { fetchPolicy: 'network-only', fetchKey },
  )
  const shown = useRef(count)
  useRefetchOnFocus(listQuery, () => ({
    ...filter,
    count: Math.min(Math.max(shown.current, MAINTENANCE_PAGE_SIZE), MAX_PAGE_SIZE),
  }))
  const reportLoaded = useCallback(
    (length: number) => {
      shown.current = length
      onLoaded(length)
    },
    [onLoaded],
  )

  return <MaintenanceCycles query={query} onLoaded={reportLoaded} {...props} />
}

function MaintenanceCycles({
  query,
  empty,
  onLoaded,
  onTotal,
  ...actions
}: MaintenanceCyclesProps & { query: MaintenanceList_query$key }) {
  const { t } = useTranslation()
  const [openId, setOpenId] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const { data, loadNext, hasNext, isLoadingNext } = usePaginationFragment<
    MaintenanceListPaginationQuery,
    MaintenanceList_query$key
  >(listFragment, query)
  const cycles = (data.maintenanceCycles.edges ?? []).map((edge) => edge.node)

  const loadMore = () => {
    if (isLoadingNext) return
    loadNext(MAINTENANCE_PAGE_SIZE, { onComplete: (error) => setFailed(error !== null) })
  }
  const canLoad = hasNext && !isLoadingNext && !failed
  const { box, end } = useLoadMoreOnScroll(canLoad, cycles.length, loadMore)
  const retry = () => {
    setFailed(false)
    loadMore()
  }

  useEffect(() => {
    onLoaded(cycles.length)
  }, [cycles.length, onLoaded])
  const { totalCount } = data.maintenanceCycles
  useEffect(() => {
    onTotal(totalCount)
  }, [totalCount, onTotal])

  if (cycles.length === 0) return empty

  return (
    <Box
      ref={box}
      role="region"
      aria-label={t('garage.maintenance.paneLabel')}
      tabIndex={0}
      position="relative"
      maxH={{ base: '20rem', md: '25rem' }}
      overflowY="auto"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
      focusVisibleRing="outside"
    >
      <Stack
        as="ul"
        role="list"
        aria-label={t('garage.maintenance.listLabel')}
        gap="0"
        listStyleType="none"
      >
        {cycles.map((cycle) => {
          const owner = cycle.bike
            ? { ...cycle.bike, kind: 'bike' as const }
            : cycle.gadget && { ...cycle.gadget, kind: 'gadget' as const }
          if (!owner) return null
          return (
            <MaintenanceRow
              key={cycle.id}
              cycle={cycle}
              owner={owner}
              open={openId === cycle.id}
              onToggle={() => setOpenId((current) => (current === cycle.id ? null : cycle.id))}
              {...actions}
            />
          )
        })}
      </Stack>
      <Box ref={end} h="1px" />
      {isLoadingNext && (
        <Flex role="status" justify="center" align="center" gap="2" py="2">
          <Spinner size="sm" />
          <Text textStyle="sm" color="fg.muted">
            {t('garage.maintenance.loadingMore')}
          </Text>
        </Flex>
      )}
      {failed && (
        <Flex role="alert" justify="center" align="center" gap="3" py="2">
          <Text textStyle="sm">{t('garage.maintenance.loadMoreFailed')}</Text>
          <Button size="sm" variant="outline" onClick={retry}>
            {t('page.retry')}
          </Button>
        </Flex>
      )}
    </Box>
  )
}
