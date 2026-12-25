import { useCallback, useEffect, useRef } from 'react'
import { fetchQuery, useRelayEnvironment, type GraphQLTaggedNode } from 'react-relay'
import type { Variables } from 'relay-runtime'

export function useRefetchOnFocus(query: GraphQLTaggedNode, variables?: () => Variables) {
  const environment = useRelayEnvironment()
  const current = useRef(variables)

  useEffect(() => {
    current.current = variables
  })

  const refetch = useCallback(() => {
    fetchQuery(environment, query, current.current?.() ?? {}, {
      fetchPolicy: 'network-only',
    }).subscribe({
      error: (error: Error) => console.error('Could not refresh the page data.', error),
    })
  }, [environment, query])

  useEffect(() => {
    window.addEventListener('focus', refetch)
    return () => window.removeEventListener('focus', refetch)
  }, [refetch])

  return refetch
}
