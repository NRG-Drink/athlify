import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchQuery, graphql, useMutation, useRelayEnvironment } from 'react-relay'
import { useSearchParams } from 'react-router-dom'
import { toaster } from '../../components/ui/toaster'
import type { useBodyStatsChartMetricsMutation } from './__generated__/useBodyStatsChartMetricsMutation.graphql'
import type { useBodyStatsChartMetricsQuery } from './__generated__/useBodyStatsChartMetricsQuery.graphql'
import {
  defaultMetricKeys,
  metricParamOf,
  parseMetricKeys,
  parseMetricParam,
  type BodyStatsMetricKey,
} from './bodyStatsMetrics'
import { readLegacyMetric } from './bodyStatsPreferences'

export const BODY_STATS_METRIC_PARAM = 'metric'

const metricsQuery = graphql`
  query useBodyStatsChartMetricsQuery {
    me {
      id
      bodyStatsChartMetrics
    }
  }
`

const metricsMutation = graphql`
  mutation useBodyStatsChartMetricsMutation($input: UpdateMeInput!) {
    updateMe(input: $input) {
      id
      bodyStatsChartMetrics
    }
  }
`

/**
 * The measurements of the Body stats chart. They are stored with the account, so they follow the user
 * to every browser. A `metric` URL parameter (one key or a comma-separated list) wins for the view
 * that the link shows; choosing metrics writes the account and the parameter. An account that has
 * not chosen yet starts with the measurement an older version kept in the browser, else the weight.
 * `metrics` is undefined until the stored choice is known. `setMetrics` writes the URL parameter into
 * `params` when it is given, for a caller that already changes the URL in the same update (a saved view).
 */
export function useBodyStatsChartMetrics() {
  const { t } = useTranslation()
  const environment = useRelayEnvironment()
  const [searchParams, setSearchParams] = useSearchParams()
  const [commit] = useMutation<useBodyStatsChartMetricsMutation>(metricsMutation)
  const [stored, setStored] = useState<readonly BodyStatsMetricKey[]>()

  useEffect(() => {
    let active = true
    const settle = (keys: readonly BodyStatsMetricKey[] | undefined) => {
      if (!active) return
      const chosen = keys && keys.length > 0 ? keys : undefined
      const legacy = readLegacyMetric()
      const next = chosen ?? (legacy ? [legacy] : defaultMetricKeys)
      setStored(next)
    }
    fetchQuery<useBodyStatsChartMetricsQuery>(
      environment,
      metricsQuery,
      {},
      { fetchPolicy: 'network-only' },
    )
      .toPromise()
      .then((data) => settle(parseMetricKeys(data?.me.bodyStatsChartMetrics)))
      .catch((error) => {
        console.error('Could not load the Body-Stats chart metrics.', error)
        settle(undefined)
      })
    return () => {
      active = false
    }
  }, [environment])

  const fromUrl = parseMetricParam(searchParams.get(BODY_STATS_METRIC_PARAM))
  const metrics = fromUrl.length > 0 ? fromUrl : stored

  const setMetrics = useCallback(
    (next: readonly BodyStatsMetricKey[], params?: URLSearchParams) => {
      const keys = parseMetricKeys(next)
      if (keys.length === 0) return
      setStored(keys)
      if (params) params.set(BODY_STATS_METRIC_PARAM, metricParamOf(keys))
      else {
        setSearchParams(
          (current) => {
            const written = new URLSearchParams(current)
            written.set(BODY_STATS_METRIC_PARAM, metricParamOf(keys))
            return written
          },
          { replace: true },
        )
      }
      const notSaved = () => {
        toaster.create({ type: 'error', title: t('bodyStats.chart.saveFailed') })
      }
      commit({
        variables: { input: { bodyStatsChartMetrics: keys } },
        onCompleted: (_response, errors) => {
          if (errors?.length) notSaved()
        },
        onError: () => notSaved(),
      })
    },
    [commit, setSearchParams, t],
  )

  return { metrics, setMetrics }
}
