import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Skeleton } from '@chakra-ui/react'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { Page } from '../../components/Page'
import { GridViewBar } from '../../components/ag-grid/GridViewBar'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useCreateEventType } from '../../hooks/useCreateEventType'
import { useCreateTag } from '../../hooks/useCreateTag'
import { useFetchKey } from '../../relay/useFetchKey'
import { useRefetchOnFocus } from '../../relay/useRefetchOnFocus'
import { knownIds } from '../activities/activityFilters'
import type { EventEquipmentRecord } from './eventEquipment'
import { EventsGrid } from './EventsGrid'
import { useEventsPageState } from './useEventsPageState'
import { eventsToolbarColumnIds } from './EventsGridState'
import type { EventsPageQuery } from './__generated__/EventsPageQuery.graphql'

const pageQuery = graphql`
  query EventsPageQuery {
    latest: events(first: 1) {
      nodes {
        id
      }
    }
    eventTypes(first: 200) {
      __id
      nodes {
        id
        name
        color
      }
      pageInfo {
        hasNextPage
      }
    }
    tags(first: 200) {
      __id
      nodes {
        id
        name
        color
      }
    }
    bikes(first: 200) {
      nodes {
        id
        brand
        model
        nickname
        deactivationDate
      }
    }
    gadgets(first: 200) {
      nodes {
        id
        brand
        model
        nickname
        deactivationDate
      }
    }
  }
`

const NO_ENTRIES: readonly never[] = []

function EventsContent({ fetchKey }: { fetchKey: number }) {
  const data = useLazyLoadQuery<EventsPageQuery>(
    pageQuery,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  const refetch = useRefetchOnFocus(pageQuery)
  const known = useMemo(() => knownIds(data.eventTypes), [data.eventTypes])
  const state = useEventsPageState(known)
  const typeMutation = useCreateEventType(data.eventTypes?.__id)
  const tagMutation = useCreateTag(data.tags?.__id)
  const equipment = useMemo<EventEquipmentRecord[]>(
    () => [
      ...(data.bikes?.nodes ?? NO_ENTRIES).map((bike) => ({ ...bike, __typename: 'Bike' })),
      ...(data.gadgets?.nodes ?? NO_ENTRIES).map((gadget) => ({ ...gadget, __typename: 'Gadget' })),
    ],
    [data.bikes, data.gadgets],
  )

  return (
    <Box display="grid" gap="4">
      <GridViewBar
        namespace="events"
        filters={state.filters}
        views={state.views}
        columnIds={eventsToolbarColumnIds}
        columnLabelKeys={{ delete: 'actions' }}
        columnState={state.columnState}
        onColumnVisibleChange={state.onColumnVisibleChange}
        onColumnPinChange={state.onColumnPinChange}
      />
      <EventsGrid
        where={state.where}
        filterModel={state.filterModel}
        sortModel={state.sortModel}
        columnState={state.columnState}
        resetTableVersion={state.resetTableVersion}
        types={data.eventTypes?.nodes ?? NO_ENTRIES}
        onCreateType={typeMutation.createType}
        isCreatingType={typeMutation.isCreating}
        tags={data.tags?.nodes ?? NO_ENTRIES}
        equipment={equipment}
        onCreateTag={tagMutation.createTag}
        isCreatingTag={tagMutation.isCreating}
        onColumnStateChange={state.onColumnStateChange}
        onGridStateChange={state.onGridStateChange}
        filtered={state.narrowed || Boolean(data.latest?.nodes?.length)}
        onShowAll={state.filters.onShowAll}
        onAddedOrRemoved={refetch}
      />
    </Box>
  )
}

export const EventsPage = () => {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()

  return (
    <Page title={t('nav.events')} hideTitle>
      <QueryBoundary
        onRetry={retry}
        fallback={
          <Skeleton h="80" borderRadius="l3" role="status" aria-label={t('page.loading')} />
        }
        errorMessage={t('events.loadFailed')}
      >
        <EventsContent fetchKey={fetchKey} />
      </QueryBoundary>
    </Page>
  )
}
