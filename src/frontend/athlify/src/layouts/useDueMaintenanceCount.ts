import { useEffect, useState } from 'react'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import { useLocation } from 'react-router-dom'
import { maintenanceEvents } from '../lib/maintenanceEvents'
import { useFetchKey } from '../relay/useFetchKey'
import type { useDueMaintenanceCountQuery as CountQueryType } from './__generated__/useDueMaintenanceCountQuery.graphql'

const countQuery = graphql`
  query useDueMaintenanceCountQuery {
    dueMaintenanceCycleCount
  }
`

export function useDueMaintenanceCount(): number | null {
  const environment = useRelayEnvironment()
  const { pathname } = useLocation()
  const [fetchKey, refetch] = useFetchKey()
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    maintenanceEvents.addEventListener('changed', refetch)
    return () => maintenanceEvents.removeEventListener('changed', refetch)
  }, [refetch])

  useEffect(() => {
    const subscription = fetchQuery<CountQueryType>(
      environment,
      countQuery,
      {},
      { fetchPolicy: 'network-only' },
    ).subscribe({
      next: (data) => setCount(data.dueMaintenanceCycleCount ?? null),
      error: () => setCount(null),
    })
    return () => subscription.unsubscribe()
  }, [environment, pathname, fetchKey])

  return count
}
