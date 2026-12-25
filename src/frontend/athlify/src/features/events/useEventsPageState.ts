import { createFlatGridUrlFormat } from '../../components/ag-grid/createFlatGridUrlFormat'
import {
  useGridPageState,
  type GridPageFilterControls,
  type GridPageStateConfig,
  type GridSavedViewControls,
} from '../../components/ag-grid/useGridPageState'
import { useCallback } from 'react'
import { localDateKey, resolveDateKey } from '../../lib/period'
import type { EventFilterInput } from './__generated__/EventsManagementPageQuery.graphql'
import {
  EVENTS_COLUMN_STORAGE_KEY,
  eventsGridStateCodec,
  type EventsColumnState,
} from './EventsGridState'
import { pruneEventTypeFilter } from './pruneEventTypeFilter'

export type EventsPageFilterControls = GridPageFilterControls
export type EventsSavedViewControls = GridSavedViewControls<EventsColumnState>

export function toGraphQLDate(dateString: string): string | undefined {
  if (!dateString) return undefined
  const key = resolveDateKey(dateString)
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) return key

  return localDateKey(new Date(key))
}

export function buildEventsWhere({
  from,
  to,
  term,
}: {
  from: string
  to: string
  term: string
}): EventFilterInput | null {
  const clauses: EventFilterInput[] = []
  if (from) {
    const start = toGraphQLDate(from)
    clauses.push({
      or: [
        { endDate: { gte: start } },
        { and: [{ endDate: { eq: null } }, { startDate: { gte: start } }] },
      ],
    })
  }
  if (to) clauses.push({ startDate: { lte: toGraphQLDate(to) } })
  if (term)
    clauses.push({ or: [{ name: { contains: term } }, { description: { contains: term } }] })
  return clauses.length === 0 ? null : clauses.length === 1 ? clauses[0]! : { and: clauses }
}

const config: GridPageStateConfig<EventsColumnState, EventFilterInput> = {
  url: createFlatGridUrlFormat(eventsGridStateCodec, { quick: 'q', from: 'from', to: 'to' }),
  savedView: eventsGridStateCodec.savedView,
  columnStorageKey: EVENTS_COLUMN_STORAGE_KEY,
  searchStorageKey: 'athlify.events.search.v1',
  viewStorageKey: 'athlify.events.view.v1',
  savedViewScope: 'EVENTS',
  storageLabel: 'My Events',
  widthKey: 'events',
  buildWhere: buildEventsWhere,
}

export function useEventsPageState(knownTypeIds?: ReadonlySet<string>) {
  const prune = useCallback(
    (model: Record<string, unknown>) => pruneEventTypeFilter(model, knownTypeIds),
    [knownTypeIds],
  )
  return useGridPageState(config, undefined, prune)
}
