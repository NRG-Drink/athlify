import { useCallback, useEffect, useRef, useState } from 'react'
import { graphql, useRelayEnvironment } from 'react-relay'
import type { Environment } from 'relay-runtime'
import type { ActivityRow } from '../../../lib/aggregate'
import { CTL_DAYS } from '../../../lib/fitness'
import { dateFromKey, localDateKey, type DateRange } from '../../../lib/period'
import { shiftWeekKey, weekStartKey } from './calendarRange'
import { dayEndIso, dayStartIso } from '../../body-stats/BodyStatsGridQuery'
import { fetchAllPages } from '../../../relay/fetchAllPages'
import { activityQueryVariables, type ActivityQuery } from '../activityQuery'
import type {
  useCalendarDataActivitiesQuery,
  useCalendarDataActivitiesQuery$variables,
} from './__generated__/useCalendarDataActivitiesQuery.graphql'

/** Days of activities loaded before the calendar so the fitness values are already warmed up. */
const WARM_UP_DAYS = CTL_DAYS * 3

const activitiesQuery = graphql`
  query useCalendarDataActivitiesQuery($first: Int!, $after: String, $where: ActivityFilterInput) {
    activities(first: $first, after: $after, where: $where, order: [{ date: ASC }, { id: ASC }]) {
      nodes {
        id
        date
        type {
          id
          name
          color
        }
        name
        description
        time
        elapsedTime
        distance
        averageSpeed
        elevationGain
        tss
        heartRateMin
        heartRateMax
        heartRateAverage
        mood
        effort
        wind
        source
        bike {
          id
          brand
          model
          nickname
        }
        gadgets {
          id
          brand
          model
          nickname
        }
        tags {
          id
          name
        }
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`

type Connection = NonNullable<useCalendarDataActivitiesQuery['response']['activities']>
export type CalendarNode = NonNullable<Connection['nodes']>[number]
type Where = useCalendarDataActivitiesQuery$variables['where']

export interface CalendarRequest {
  range: DateRange
  /** The shared activity filters; their date range is replaced by `range`. */
  query: ActivityQuery
}

/** The filters of the table without its date range: the calendar owns the dates. */
function filterWhere(query: ActivityQuery): NonNullable<Where>[] {
  const gridFilters = Object.fromEntries(
    Object.entries(query.gridFilters).filter(([column]) => column !== 'date'),
  )
  const { where } = activityQueryVariables({
    ...query,
    gridFilters,
    fromFilter: '',
    toFilter: '',
  })
  return where ? [where as NonNullable<Where>] : []
}

export function calendarWhere({ range, query }: CalendarRequest): Where {
  const start = dayStartIso(range.from)
  const end = dayEndIso(range.to)
  const conditions = filterWhere(query)
  if (start) conditions.push({ date: { gte: start } })
  if (end) conditions.push({ date: { lte: end } })
  return { and: conditions }
}

export function warmUpWhere({ range, query }: CalendarRequest): Where {
  const from = dateFromKey(range.from)
  const start = dayStartIso(
    localDateKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() - WARM_UP_DAYS)),
  )
  const end = dayStartIso(range.from)
  const conditions = filterWhere(query)
  conditions.push({ tss: { neq: null } })
  if (start) conditions.push({ date: { gte: start } })
  if (end) conditions.push({ date: { lt: end } })
  return { and: conditions }
}

const toRow = (node: CalendarNode): ActivityRow => ({
  date: new Date(node.date),
  time: node.time,
  distance: node.distance,
  elevationGain: node.elevationGain ?? null,
  tss: node.tss ?? null,
})

const loadNodes = (environment: Environment, where: Where) =>
  fetchAllPages<useCalendarDataActivitiesQuery, CalendarNode>(
    environment,
    activitiesQuery,
    where,
    (response) => response.activities,
  )

/** Weeks loaded around the anchor at first, and per scroll step afterwards. */
const INITIAL_WEEKS_EACH_SIDE = 6
const STEP_WEEKS = 8

/** The loaded weeks and what they hold, keyed by id so overlapping loads do not duplicate. */
export interface CalendarWindow {
  /** Monday of the first loaded week. */
  first: string
  /** Sunday of the last loaded week. */
  last: string
  activities: ReadonlyMap<string, CalendarNode>
  /** The filtered activities with a TSS in the window and the warm-up days before it. */
  fitness: ReadonlyMap<string, CalendarNode>
}

interface Chunk {
  activities: CalendarNode[]
  warmUp: CalendarNode[]
}

/** One request for the range and, when asked, the warm-up days before it that carry a TSS. */
async function loadChunk(
  environment: Environment,
  request: CalendarRequest,
  withWarmUp: boolean,
): Promise<Chunk> {
  const range = calendarWhere(request)
  const where: Where = withWarmUp
    ? { or: [range as NonNullable<Where>, warmUpWhere(request) as NonNullable<Where>] }
    : range
  const nodes = await loadNodes(environment, where)
  const rangeStart = dayStartIso(request.range.from)
  const startTime = rangeStart ? new Date(rangeStart).getTime() : 0
  const inRange = (node: CalendarNode) => !withWarmUp || new Date(node.date).getTime() >= startTime
  return { activities: nodes.filter(inRange), warmUp: nodes.filter((node) => !inRange(node)) }
}

function merge(window: CalendarWindow, first: string, last: string, chunk: Chunk): CalendarWindow {
  const activities = new Map(window.activities)
  const fitness = new Map(window.fitness)
  for (const node of chunk.warmUp) fitness.set(node.id, node)
  for (const node of chunk.activities) {
    activities.set(node.id, node)
    if (node.tss != null) fitness.set(node.id, node)
  }
  return { first, last, activities, fitness }
}

/** The activities of the window as rows for the fitness values, oldest first. */
export function fitnessRows(window: CalendarWindow): ActivityRow[] {
  return [...window.fitness.values()].map(toRow).sort((a, b) => a.date.getTime() - b.date.getTime())
}

const EMPTY: Omit<CalendarWindow, 'first' | 'last'> = {
  activities: new Map(),
  fitness: new Map(),
}

const lastOf = (firstKey: string, weeks: number) =>
  localDateKey(addDays(dateFromKey(shiftWeekKey(firstKey, weeks - 1)), 6))

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

type State =
  { status: 'loading' } | { status: 'failed' } | { status: 'ready'; window: CalendarWindow }

/**
 * The activities of a window of whole weeks around `anchor` (a day key), as many pages as it
 * takes. The window grows by `extend` when the calendar scrolls; the data already loaded stays.
 * It reloads, keeping its weeks, when the filters or `refreshKey` change and starts over when the
 * anchor changes.
 */
export function useCalendarData(query: ActivityQuery, anchor: { key: string }, refreshKey: number) {
  const environment = useRelayEnvironment()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [retryCount, setRetryCount] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const windowRef = useRef<CalendarWindow | null>(null)
  const anchorRef = useRef<{ key: string } | null>(null)
  const generation = useRef(0)
  const busy = useRef(false)
  const queryKey = JSON.stringify(query)

  useEffect(() => {
    const current = ++generation.current
    busy.current = false
    const parsed = JSON.parse(queryKey) as ActivityQuery
    const kept = anchorRef.current === anchor ? windowRef.current : null
    const first =
      kept?.first ?? shiftWeekKey(weekStartKey(dateFromKey(anchor.key)), -INITIAL_WEEKS_EACH_SIDE)
    const last = kept?.last ?? lastOf(first, INITIAL_WEEKS_EACH_SIDE * 2 + 1)
    anchorRef.current = anchor
    if (!kept) setState({ status: 'loading' })
    loadChunk(environment, { range: { from: first, to: last }, query: parsed }, true).then(
      (chunk) => {
        if (generation.current !== current) return
        windowRef.current = merge({ first, last, ...EMPTY }, first, last, chunk)
        setState({ status: 'ready', window: windowRef.current })
      },
      (error) => {
        console.error('Could not load the calendar.', error)
        if (generation.current === current) setState({ status: 'failed' })
      },
    )
  }, [environment, queryKey, anchor, refreshKey, retryCount])

  const extend = useCallback(
    (direction: 'up' | 'down') => {
      const window = windowRef.current
      if (!window || busy.current) return
      const current = generation.current
      const first = direction === 'up' ? shiftWeekKey(window.first, -STEP_WEEKS) : window.first
      const last =
        direction === 'up'
          ? window.last
          : localDateKey(addDays(dateFromKey(window.last), STEP_WEEKS * 7))
      const range =
        direction === 'up'
          ? { from: first, to: localDateKey(addDays(dateFromKey(window.first), -1)) }
          : { from: localDateKey(addDays(dateFromKey(window.last), 1)), to: last }
      busy.current = true
      setLoadingMore(true)
      loadChunk(
        environment,
        { range, query: JSON.parse(queryKey) as ActivityQuery },
        direction === 'up',
      )
        .then(
          (chunk) => {
            if (generation.current !== current) return
            windowRef.current = merge(window, first, last, chunk)
            setState({ status: 'ready', window: windowRef.current })
          },
          (error) => console.error('Could not load more of the calendar.', error),
        )
        .finally(() => {
          if (generation.current !== current) return
          busy.current = false
          setLoadingMore(false)
        })
    },
    [environment, queryKey],
  )

  const retry = useCallback(() => setRetryCount((count) => count + 1), [])
  return { state, loadingMore, extend, retry }
}
