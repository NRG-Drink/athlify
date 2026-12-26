import { useEffect, useState } from 'react'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import { profileEvents } from '../lib/profileEvents'
import { useFetchKey } from '../relay/useFetchKey'
import type { useCurrentProfileQuery as ProfileQueryType } from './__generated__/useCurrentProfileQuery.graphql'

const profileQuery = graphql`
  query useCurrentProfileQuery {
    me {
      id
      firstName
      lastName
      avatarId
    }
  }
`

export function useCurrentProfile(): ProfileQueryType['response']['me'] | null {
  const environment = useRelayEnvironment()
  const [fetchKey, refetch] = useFetchKey()
  const [profile, setProfile] = useState<ProfileQueryType['response']['me'] | null>(null)

  useEffect(() => {
    profileEvents.addEventListener('changed', refetch)
    return () => profileEvents.removeEventListener('changed', refetch)
  }, [refetch])

  useEffect(() => {
    const subscription = fetchQuery<ProfileQueryType>(
      environment,
      profileQuery,
      {},
      { fetchPolicy: 'network-only' },
    ).subscribe({
      next: (data) => setProfile(data.me ?? null),
      error: () => setProfile(null),
    })
    return () => subscription.unsubscribe()
  }, [environment, fetchKey])

  return profile
}
