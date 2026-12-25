import { useEffect, useState } from 'react'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import type { ChecklistOption } from '../../components/Checklist'
import { knownIds, type KnownActivityIds } from '../activities/activityFilters'
import type { useDashboardFilterOptionsQuery } from './__generated__/useDashboardFilterOptionsQuery.graphql'

const optionsQuery = graphql`
  query useDashboardFilterOptionsQuery {
    activityTypes(first: 200) {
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
      nodes {
        id
        name
        color
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`

export interface DashboardFilterList {
  options: ChecklistOption[]
  hasMore: boolean
}

interface DashboardFilterOptions {
  types: DashboardFilterList
  tags: DashboardFilterList
  /** The ids that exist; a set is missing until loaded or when not all of its list is loaded. */
  known: KnownActivityIds
}

const EMPTY: DashboardFilterOptions = {
  types: { options: [], hasMore: false },
  tags: { options: [], hasMore: false },
  known: {},
}

interface Connection {
  readonly nodes?: readonly { id: string; name: string; color?: string | null }[] | null
  readonly pageInfo: { readonly hasNextPage: boolean }
}

const toList = (connection: Connection | null | undefined): DashboardFilterList => ({
  options: (connection?.nodes ?? []).map((node) => ({
    id: node.id,
    label: node.name,
    ...('color' in node && { color: node.color }),
  })),
  hasMore: connection?.pageInfo.hasNextPage ?? false,
})

/** The user's activity types and tags as filter options; a failed load leaves both empty. */
export function useDashboardFilterOptions(): DashboardFilterOptions {
  const environment = useRelayEnvironment()
  const [result, setResult] = useState(EMPTY)

  useEffect(() => {
    let cancelled = false
    fetchQuery<useDashboardFilterOptionsQuery>(
      environment,
      optionsQuery,
      {},
      {
        fetchPolicy: 'network-only',
      },
    )
      .toPromise()
      .then(
        (response) => {
          if (cancelled) return
          setResult({
            types: toList(response?.activityTypes),
            tags: toList(response?.tags),
            known: {
              typeIds: knownIds(response?.activityTypes),
              tagIds: knownIds(response?.tags),
            },
          })
        },
        (error) => console.error('Could not load the filter options of the dashboard.', error),
      )
    return () => {
      cancelled = true
    }
  }, [environment])

  return result
}
