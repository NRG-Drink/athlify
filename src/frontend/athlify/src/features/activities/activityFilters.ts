import type { ChecklistOption } from '../../components/Checklist'
import { parseRating, ratingScales } from './ratingScales'

/** Each filter holds the ticked values; an empty or missing list means the filter is off. */
export interface ActivityFilters {
  typeIds?: string[]
  bikeIds?: string[]
  tagIds?: string[]
  winds?: number[]
}

/** The ids that still exist; a missing set means they are not all known, so nothing is dropped. */
export interface KnownActivityIds {
  typeIds?: ReadonlySet<string>
  tagIds?: ReadonlySet<string>
}

/** The ids of a loaded list, or undefined when the list is missing or holds only its first page. */
export function knownIds(
  connection:
    | {
        readonly nodes?: ReadonlyArray<{ readonly id: string }> | null
        readonly pageInfo?: { readonly hasNextPage: boolean }
      }
    | null
    | undefined,
): ReadonlySet<string> | undefined {
  if (!connection?.nodes || connection.pageInfo?.hasNextPage) return undefined
  return new Set(connection.nodes.map(({ id }) => id))
}

/** Drops filter values of deleted types and tags; returns the same object when there are none. */
export function pruneActivityFilters(
  filters: ActivityFilters,
  known: KnownActivityIds,
): ActivityFilters {
  const prune = (ids: string[] | undefined, existing: ReadonlySet<string> | undefined) => {
    if (!ids || !existing || ids.every((id) => existing.has(id))) return ids
    return orUndefined(ids.filter((id) => existing.has(id)))
  }
  const typeIds = prune(filters.typeIds, known.typeIds)
  const tagIds = prune(filters.tagIds, known.tagIds)
  return typeIds === filters.typeIds && tagIds === filters.tagIds
    ? filters
    : { ...filters, typeIds, tagIds }
}

/** The URL parameter of the bike filter before vehicles were renamed to bikes. */
const LEGACY_BIKE_PARAM = 'vehicle'

/** Global IDs encode the type name, so an ID that was issued for a `Vehicle` is the same record's `Bike` ID. */
export function upgradeLegacyBikeId(id: string): string {
  try {
    const match = atob(id).match(/^Vehicle:(\d+)$/)
    return match ? btoa(`Bike:${match[1]}`) : id
  } catch {
    return id
  }
}

/** Distinct, non-empty values of a repeated URL parameter. */
function readValues(params: URLSearchParams, key: string): string[] {
  return [...new Set(params.getAll(key).filter(Boolean))]
}

const orUndefined = <T>(list: T[]) => (list.length > 0 ? list : undefined)

const windValues = (ids: readonly string[]) =>
  ids
    .map((id) => parseRating(ratingScales.wind, id))
    .filter((value): value is number => value !== undefined)

export function parseActivityFilters(params: URLSearchParams): ActivityFilters {
  return {
    typeIds: orUndefined(readValues(params, 'type')),
    bikeIds: orUndefined([
      ...new Set([
        ...readValues(params, 'bike'),
        ...readValues(params, LEGACY_BIKE_PARAM).map(upgradeLegacyBikeId),
      ]),
    ]),
    tagIds: orUndefined(readValues(params, 'tag')),
    winds: orUndefined(windValues(readValues(params, 'wind'))),
  }
}

export function hasActivityFilters(filters: ActivityFilters) {
  return Object.values(filters).some((values) => values && values.length > 0)
}

/** OR within a filter (`in`); the filters are combined with AND by the backend. */
export function activityFiltersToWhere(filters: ActivityFilters) {
  const where: {
    type?: { id: { in: string[] } }
    bike?: { id: { in: string[] } }
    tags?: { some: { id: { in: string[] } } }
    wind?: { in: number[] }
  } = {}
  if (filters.typeIds) where.type = { id: { in: filters.typeIds } }
  if (filters.bikeIds) where.bike = { id: { in: filters.bikeIds } }
  if (filters.tagIds) where.tags = { some: { id: { in: filters.tagIds } } }
  if (filters.winds) where.wind = { in: filters.winds }
  return Object.keys(where).length > 0 ? where : undefined
}

/** Each filter key, in column order, with the field of ActivityFilters that holds its values. The key is also the URL parameter. */
export const activityFilterFields = {
  type: 'typeIds',
  bike: 'bikeIds',
  tag: 'tagIds',
  wind: 'winds',
} as const satisfies Record<string, keyof ActivityFilters>

export type ActivityFilterKey = keyof typeof activityFilterFields

const activityFilterKeys = Object.keys(activityFilterFields) as ActivityFilterKey[]

export function applyActivityFilters(params: URLSearchParams, filters: ActivityFilters) {
  const next = new URLSearchParams(params)
  next.delete(LEGACY_BIKE_PARAM)
  for (const key of activityFilterKeys) {
    next.delete(key)
    for (const value of filters[activityFilterFields[key]] ?? []) next.append(key, String(value))
  }
  return next
}

/** Sets the ticked values of one filter; an empty list turns it off. Unknown enum values are ignored. */
export function setActivityFilterValues(
  filters: ActivityFilters,
  key: ActivityFilterKey,
  ids: readonly string[],
): ActivityFilters {
  switch (key) {
    case 'type':
      return { ...filters, typeIds: orUndefined([...ids]) }
    case 'bike':
      return { ...filters, bikeIds: orUndefined([...ids]) }
    case 'tag':
      return { ...filters, tagIds: orUndefined([...ids]) }
    case 'wind':
      return { ...filters, winds: orUndefined(windValues(ids)) }
  }
}

export type FilterOption = ChecklistOption
