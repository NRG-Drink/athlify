import type { ChecklistOption } from '../../components/Checklist'

/** Wind from 1 (calm) to 5 (stormy), as text because the pickers and the URL carry text; the API takes the number. */
export const winds = ['1', '2', '3', '4', '5'] as const
export type Wind = (typeof winds)[number]

/** Mood from 1 (very bad) to 5 (very good), as text like the wind. */
export const moods = ['1', '2', '3', '4', '5'] as const
export type Mood = (typeof moods)[number]

/** The names that wind and mood had before they became numbers; URLs and saved views may still hold them. */
const LEGACY_SCALE_NAMES: Readonly<Record<string, string>> = {
  CALM: '1',
  LIGHT: '2',
  MODERATE: '3',
  STRONG: '4',
  STORMY: '5',
  VERY_BAD: '1',
  BAD: '2',
  NEUTRAL: '3',
  GOOD: '4',
  VERY_GOOD: '5',
}

/** A wind or mood value with an old name replaced by its number; anything else is returned as it is. */
export function upgradeLegacyScale(value: string): string {
  return Object.hasOwn(LEGACY_SCALE_NAMES, value) ? LEGACY_SCALE_NAMES[value] : value
}

/** Each filter holds the ticked values; an empty or missing list means the filter is off. */
export interface ActivityFilters {
  typeIds?: string[]
  bikeIds?: string[]
  tagIds?: string[]
  winds?: Wind[]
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

/** The value as one of the allowed enum values, or undefined. */
export function asEnum<T extends string>(
  allowed: readonly T[],
  value: string | null | undefined,
): T | undefined {
  return allowed.find((item) => item === value)
}

/** The ids that are allowed enum values, in their order; unknown ones are dropped. */
const enumValues = <T extends string>(allowed: readonly T[], ids: readonly string[]) =>
  ids.map((id) => asEnum(allowed, id)).filter((value): value is T => value !== undefined)

const orUndefined = <T>(list: T[]) => (list.length > 0 ? list : undefined)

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
    winds: orUndefined(enumValues(winds, readValues(params, 'wind').map(upgradeLegacyScale))),
  }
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
  if (filters.winds) where.wind = { in: filters.winds.map(Number) }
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
    for (const value of filters[activityFilterFields[key]] ?? []) next.append(key, value)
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
      return { ...filters, winds: orUndefined(enumValues(winds, ids.map(upgradeLegacyScale))) }
  }
}

export type FilterOption = ChecklistOption
