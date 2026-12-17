import { useEffect, useState } from 'react'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import type { FilterOption } from './activityFilters'
import type { useActivityTypeOptionsQuery } from './__generated__/useActivityTypeOptionsQuery.graphql'

const typesQuery = graphql`
  query useActivityTypeOptionsQuery {
    activityTypes(first: 200) {
      nodes {
        id
        name
      }
    }
  }
`

/** The user's activity types as options, for a dialog without a page query; empty until loaded. */
export function useActivityTypeOptions(): FilterOption[] {
  const environment = useRelayEnvironment()
  const [options, setOptions] = useState<FilterOption[]>([])

  useEffect(() => {
    const subscription = fetchQuery<useActivityTypeOptionsQuery>(environment, typesQuery, {}, {
      fetchPolicy: 'network-only',
    }).subscribe({
      next: (response) =>
        setOptions(
          (response.activityTypes?.nodes ?? []).map(({ id, name }) => ({ id, label: name })),
        ),
      error: (error: Error) => console.error('Could not load the activity types.', error),
    })
    return () => subscription.unsubscribe()
  }, [environment])

  return options
}
