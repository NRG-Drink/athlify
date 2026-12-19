import { fetchQuery } from 'react-relay'
import type { Environment, GraphQLTaggedNode, OperationType } from 'relay-runtime'
import { CHART_PAGE_SIZE } from '../components/ag-grid/gridPaging'

interface Connection<T> {
  nodes: ReadonlyArray<T> | null | undefined
  pageInfo: { endCursor: string | null | undefined; hasNextPage: boolean }
}

async function loadAll<T>(
  loadPage: (after: string | null) => Promise<Connection<T> | undefined | null>,
): Promise<T[]> {
  const rows: T[] = []
  let after: string | null = null
  for (;;) {
    const connection: Connection<T> | undefined | null = await loadPage(after)
    if (!connection) throw new Error('The request returned no connection.')
    rows.push(...(connection.nodes ?? []))
    if (!connection.pageInfo.hasNextPage || !connection.pageInfo.endCursor) return rows
    after = connection.pageInfo.endCursor
  }
}

const network = { fetchPolicy: 'network-only' } as const

/** Fetches every page of a connection, oldest first, past the cache. */
export function fetchAllPages<Q extends OperationType, T>(
  environment: Environment,
  query: GraphQLTaggedNode,
  where: Q['variables'] extends { where?: infer W } ? W | undefined : never,
  selectConnection: (response: Q['response']) => Connection<T> | undefined | null,
  /** Further variables of the query, the same for every page. */
  variables: object = {},
): Promise<T[]> {
  return loadAll(async (after) => {
    const response = await fetchQuery<Q>(
      environment,
      query,
      { ...variables, first: CHART_PAGE_SIZE, after, where } as Q['variables'],
      network,
    ).toPromise()
    return response ? selectConnection(response) : undefined
  })
}
