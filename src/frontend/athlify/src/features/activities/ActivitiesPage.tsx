import { MERGE_PARAM } from './activityMerge'
import { Button, Stack } from '@chakra-ui/react'
import { useMemo } from 'react'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { useRememberedSearch } from '../../components/useRememberedSearch'
import { useTranslation } from 'react-i18next'
import { LuBike, LuRotateCcw } from 'react-icons/lu'
import { Page, PageEmptyState } from '../../components/Page'
import { GridViewBar } from '../../components/ag-grid/GridViewBar'
import { PageActions } from '../../layouts/PageActions'
import { DataTableSkeleton } from '../../components/DataTableSkeleton'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { equipmentLabel } from '../../lib/equipment'
import { hasActivityFilters, knownIds, type FilterOption } from './activityFilters'
import { activityFilterColumns } from './activityQuery'
import { activitiesColumnLabelKeys, activitiesToolbarColumnIds } from './ActivitiesGridState'
import { ActivityViewBarFilters } from './ActivityViewBarFilters'
import { ActivitiesViewToggle } from './ActivitiesViewToggle'
import { ActivitiesTable } from './ActivitiesTable'
import { useCreateActivityType } from '../../hooks/useCreateActivityType'
import { useCreateTag } from '../../hooks/useCreateTag'
import { useRefetchOnFocus } from '../../relay/useRefetchOnFocus'
import { useActivitiesPageState } from './useActivitiesPageState'
import { ACTIVITIES_SEARCH_STORAGE_KEY } from './useActivityFilterState'
import type { ActivitiesPageQuery } from './__generated__/ActivitiesPageQuery.graphql'

const pageQuery = graphql`
  query ActivitiesPageQuery {
    activityTypes(first: 200) {
      __id
      nodes {
        id
        name
      }
      pageInfo {
        hasNextPage
      }
    }
    bikes(first: 200) {
      nodes {
        id
        uid
        hasPhoto
        brand
        model
        nickname
      }
      pageInfo {
        hasNextPage
      }
    }
    gadgets(first: 200) {
      nodes {
        id
        uid
        hasPhoto
        brand
        model
        nickname
        purchaseDate
        deactivationDate
        bikes {
          id
        }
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
      pageInfo {
        hasNextPage
      }
    }
    # The most recent activity regardless of filters: a new one starts with its type.
    latest: activities(first: 1, order: [{ date: DESC }, { id: DESC }]) {
      nodes {
        id
        type {
          id
        }
      }
    }
  }
`

type Equipment = { id: string; brand: string; model: string; nickname?: string | null }

const equipmentOptions = (items: readonly Equipment[] | null | undefined): FilterOption[] =>
  items?.map((item) => ({ id: item.id, label: equipmentLabel(item) })) ?? []

const namedOptions = (
  items: readonly { id: string; name: string }[] | null | undefined,
): FilterOption[] => items?.map((tag) => ({ id: tag.id, label: tag.name })) ?? []

const NO_ENTRIES: readonly never[] = []

interface ContentProps {
  fetchKey: number
}

function ActivitiesContent({ fetchKey }: ContentProps) {
  const { t } = useTranslation()
  const queryData = useLazyLoadQuery<ActivitiesPageQuery>(
    pageQuery,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  useRefetchOnFocus(pageQuery)
  const known = useMemo(
    () => ({ typeIds: knownIds(queryData.activityTypes), tagIds: knownIds(queryData.tags) }),
    [queryData.activityTypes, queryData.tags],
  )
  const pageState = useActivitiesPageState(known)
  const { query } = pageState
  const tagMutation = useCreateTag(queryData.tags?.__id)

  const typeMutation = useCreateActivityType(queryData.activityTypes?.__id)

  const types = useMemo(
    () => namedOptions(queryData.activityTypes?.nodes),
    [queryData.activityTypes],
  )
  const bikes = useMemo(() => equipmentOptions(queryData.bikes?.nodes), [queryData.bikes])
  const gadgets = useMemo(() => equipmentOptions(queryData.gadgets?.nodes), [queryData.gadgets])
  const tags = useMemo(() => namedOptions(queryData.tags?.nodes), [queryData.tags])
  const hasMoreBikes = queryData.bikes?.pageInfo.hasNextPage ?? false
  const hasMoreGadgets = queryData.gadgets?.pageInfo.hasNextPage ?? false
  const hasMoreTags = queryData.tags?.pageInfo.hasNextPage ?? false
  const latest = queryData.latest?.nodes?.[0]

  const filtered =
    hasActivityFilters(query.filters) ||
    Object.keys(query.gridFilters).length > 0 ||
    Boolean(query.quickFilter || query.fromFilter || query.toFilter)

  const emptyMessage = useMemo(
    () =>
      filtered ? (
        <PageEmptyState
          icon={LuBike}
          title={t('activities.empty.filteredTitle')}
          message={t('activities.empty.filteredMessage')}
          action={
            <Button onClick={pageState.filters.onResetFilters}>
              <LuRotateCcw aria-hidden />
              {t('activities.filters.reset')}
            </Button>
          }
        />
      ) : (
        <PageEmptyState
          icon={LuBike}
          title={t('activities.empty.title')}
          message={t('activities.empty.message')}
        />
      ),
    [filtered, pageState.filters.onResetFilters, t],
  )

  return (
    <Stack gap="4">
      <GridViewBar
        namespace="activities"
        filters={pageState.filters}
        views={pageState.views}
        columnIds={activitiesToolbarColumnIds}
        columnLabelKeys={activitiesColumnLabelKeys}
        columnState={pageState.columnState}
        onColumnVisibleChange={pageState.onColumnVisibleChange}
        pageFilters={{
          columnIds: activityFilterColumns,
          activeCount: Object.values(query.filters).filter((values) => values?.length).length,
          content: (
            <ActivityViewBarFilters
              filters={query.filters}
              types={types}
              bikes={bikes}
              tags={tags}
              hasMoreBikes={hasMoreBikes}
              hasMoreTags={hasMoreTags}
              onChange={pageState.filters.onActivityFilterChange}
            />
          ),
        }}
      />
      <ActivitiesTable
        query={query}
        filterModel={pageState.filterModel}
        types={types}
        typeRecords={queryData.activityTypes?.nodes ?? NO_ENTRIES}
        onCreateType={typeMutation.createType}
        isCreatingType={typeMutation.isCreating}
        bikes={bikes}
        bikeRecords={queryData.bikes?.nodes ?? []}
        gadgets={gadgets}
        gadgetRecords={queryData.gadgets?.nodes ?? []}
        mountable={queryData.gadgets?.nodes ?? NO_ENTRIES}
        tags={tags}
        tagRecords={queryData.tags?.nodes ?? NO_ENTRIES}
        onCreateTag={tagMutation.createTag}
        isCreatingTag={tagMutation.isCreating}
        hasMoreBikes={hasMoreBikes}
        hasMoreGadgets={hasMoreGadgets}
        hasMoreTags={hasMoreTags}
        onGridStateChange={pageState.onGridStateChange}
        columnState={pageState.columnState}
        resetTableVersion={pageState.resetTableVersion}
        onColumnStateChange={pageState.onColumnStateChange}
        latestTypeId={latest?.type?.id}
        emptyMessage={emptyMessage}
      />
    </Stack>
  )
}

export function ActivitiesPage() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  const restored = useRememberedSearch(ACTIVITIES_SEARCH_STORAGE_KEY, [MERGE_PARAM])

  return (
    <Page title={t('nav.activities')} hideTitle>
      <PageActions slot="header" order={1}>
        <ActivitiesViewToggle current="table" />
      </PageActions>
      <QueryBoundary
        onRetry={retry}
        fallback={<DataTableSkeleton />}
        errorMessage={t('activities.loadFailed')}
      >
        {restored ? <ActivitiesContent fetchKey={fetchKey} /> : <DataTableSkeleton />}
      </QueryBoundary>
    </Page>
  )
}
