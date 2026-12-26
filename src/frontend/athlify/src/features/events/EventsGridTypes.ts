import type { EventsManagementPageQuery } from './__generated__/EventsManagementPageQuery.graphql'

type QueryEvent = NonNullable<
  NonNullable<EventsManagementPageQuery['response']['events']>['nodes']
>[number]

export type EventsRow = {
  -readonly [K in keyof QueryEvent]: QueryEvent[K]
}
