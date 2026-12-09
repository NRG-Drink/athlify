import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Skeleton } from '@chakra-ui/react'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { Page } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useCreateEventType } from '../../hooks/useCreateEventType'
import { useCreateTag } from '../../hooks/useCreateTag'
import { useFetchKey } from '../../relay/useFetchKey'
import { useRefetchOnFocus } from '../../relay/useRefetchOnFocus'
import { knownIds } from '../activities/activityFilters'
import { EventsGrid } from './EventsGrid'
import { EventsPageControls } from './EventsPageControls'
import { useEventsPageState } from './useEventsPageState'
import { useEventsPreferences } from './eventsPreferences'
import type { EventsPageQuery } from './__generated__/EventsPageQuery.graphql'

const pageQuery = graphql`
  query EventsPageQuery {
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
  }
`

const NO_ENTRIES: readonly never[] = []

function EventsContent({ fetchKey }: { fetchKey: number }) {
  const data = useLazyLoadQuery<EventsPageQuery>(
    pageQuery,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  useRefetchOnFocus(pageQuery)
  const known = useMemo(() => knownIds(data.eventTypes), [data.eventTypes])
  const state = useEventsPageState(known)
  const typeMutation = useCreateEventType(data.eventTypes?.__id)
  const tagMutation = useCreateTag(data.tags?.__id)
  const { preferences, updatePreferences } = useEventsPreferences()

  return (
    <Box display="grid" gap="6">
      <EventsPageControls
        filters={state.filters}
        views={state.views}
        open={preferences.controlsOpen}
        onOpenChange={(controlsOpen) => updatePreferences({ controlsOpen })}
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
        onCreateTag={tagMutation.createTag}
        isCreatingTag={tagMutation.isCreating}
        onColumnStateChange={state.onColumnStateChange}
        onGridStateChange={state.onGridStateChange}
      />
    </Box>
  )
}

export const EventsPage = () => {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()

  return (
    <Page title={t('nav.events')}>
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
