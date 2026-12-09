import { useEffect } from 'react'
import { fetchQuery, useRelayEnvironment, type GraphQLTaggedNode } from 'react-relay'

/** Loads the query again when the window gets the focus, so changes made in another tab show up. */
export function useRefetchOnFocus(query: GraphQLTaggedNode) {
  const environment = useRelayEnvironment()
  useEffect(() => {
    const refetch = () => {
      fetchQuery(environment, query, {}, { fetchPolicy: 'network-only' }).subscribe({
        error: (error: Error) => console.error('Could not refresh the page data.', error),
      })
    }
    window.addEventListener('focus', refetch)
    return () => window.removeEventListener('focus', refetch)
  }, [environment, query])
}
