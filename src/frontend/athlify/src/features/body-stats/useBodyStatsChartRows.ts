import { useEffect, useState } from 'react'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import { CHART_PAGE_SIZE } from '../../components/ag-grid/gridPaging'
import type { BodyMetricKey, BodyRow } from '../../lib/aggregate'
import type {
  BodyStatsChartPageQuery,
  BodyStatsFilterInput,
} from './__generated__/BodyStatsChartPageQuery.graphql'
import { bodyFieldVariables } from './bodyFieldVariables'
import { useRequestedBodyFields } from './useRequestedBodyFields'

const chartPageQuery = graphql`
  query BodyStatsChartPageQuery(
    $first: Int!
    $after: String
    $where: BodyStatsFilterInput
    $weight: Boolean!
    $bodyFat: Boolean!
    $muscle: Boolean!
    $water: Boolean!
    $bone: Boolean!
  ) {
    bodyStats(first: $first, after: $after, where: $where, order: [{ date: ASC }, { id: ASC }]) {
      nodes {
        date
        weight @include(if: $weight)
        bodyFatPercentage @include(if: $bodyFat)
        musclePercentage @include(if: $muscle)
        waterPercentage @include(if: $water)
        boneMass @include(if: $bone)
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`

export interface BodyStatsChartData {
  status: 'loading' | 'failed' | 'ready'
  /** The rows loaded last; while another measurement is loading they lack its values. */
  rows: BodyRow[]
}

interface LoadResult extends BodyStatsChartData {
  fields: readonly BodyMetricKey[]
}

type Row = Omit<BodyRow, 'date'> & { date: string }

function toRows(rows: readonly Row[]): BodyRow[] {
  return rows.map((row) => ({ ...row, date: new Date(row.date) }))
}

const NOTHING_LOADED: LoadResult = { status: 'loading', rows: [], fields: [] }

/**
 * Every measurement that matches the table's filters, oldest first, with the values of `fields`.
 * The dates always load: the chart's grouping and the grid's period column come from them. Loads
 * again when the filters or `refreshKey` change or a field is missing; while `fields` is undefined,
 * nothing loads.
 */
export function useBodyStatsChartRows(
  where: BodyStatsFilterInput | null,
  fields: readonly BodyMetricKey[] | undefined,
  refreshKey: number,
): BodyStatsChartData & { retry: () => void } {
  const environment = useRelayEnvironment()
  const [retryCount, setRetryCount] = useState(0)
  const [result, setResult] = useState<LoadResult>(NOTHING_LOADED)
  const asked = useRequestedBodyFields(fields, JSON.stringify({ where, refreshKey }))
  const requestKey = asked === undefined ? undefined : JSON.stringify({ where, fields: asked })

  useEffect(() => {
    if (requestKey === undefined) return
    let cancelled = false
    const request = JSON.parse(requestKey) as {
      where: BodyStatsFilterInput | null
      fields: BodyMetricKey[]
    }

    async function loadAll(): Promise<Row[]> {
      const rows: Row[] = []
      let after: string | null = null
      for (;;) {
        const response: BodyStatsChartPageQuery['response'] | undefined =
          await fetchQuery<BodyStatsChartPageQuery>(
            environment,
            chartPageQuery,
            {
              ...bodyFieldVariables(request.fields),
              first: CHART_PAGE_SIZE,
              after,
              where: request.where,
            },
            { fetchPolicy: 'network-only' },
          ).toPromise()
        const connection: BodyStatsChartPageQuery['response']['bodyStats'] | undefined =
          response?.bodyStats
        if (!connection) throw new Error('The body stats chart request returned no connection.')
        rows.push(...(connection.nodes ?? []))
        if (!connection.pageInfo.hasNextPage || !connection.pageInfo.endCursor) return rows
        after = connection.pageInfo.endCursor
      }
    }

    loadAll().then(
      (rows) => {
        if (!cancelled) {
          setResult({ status: 'ready', rows: toRows(rows), fields: request.fields })
        }
      },
      (error) => {
        console.error('Could not load the body stats chart.', error)
        if (!cancelled) setResult({ ...NOTHING_LOADED, status: 'failed' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [environment, requestKey, refreshKey, retryCount])

  const retry = () => {
    setResult(NOTHING_LOADED)
    setRetryCount((count) => count + 1)
  }
  const missing = fields?.some((field) => !result.fields.includes(field))
  return {
    status: result.status === 'ready' && missing ? 'loading' : result.status,
    rows: result.rows,
    retry,
  }
}
