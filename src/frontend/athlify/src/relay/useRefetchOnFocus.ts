import { useEffect, useRef } from 'react'
import { fetchQuery, useRelayEnvironment, type GraphQLTaggedNode } from 'react-relay'
import type { Variables } from 'relay-runtime'

/** Loads the query again when the window gets the focus, so changes made in another tab show up. */
export function useRefetchOnFocus(query: GraphQLTaggedNode, variables?: () => Variables) {
  const environment = useRelayEnvironment()
  const current = useRef(variables)

  useEffect(() => {
    current.current = variables
  })

  useEffect(() => {
    const refetch = () => {
      fetchQuery(environment, query, current.current?.() ?? {}, {
        fetchPolicy: 'network-only',
      }).subscribe({
        error: (error: Error) => console.error('Could not refresh the page data.', error),
      })
    }
    window.addEventListener('focus', refetch)
    return () => window.removeEventListener('focus', refetch)
  }, [environment, query])
}
