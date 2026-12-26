import { isRecord } from '../../lib/json'

/** URL parameters that older links and remembered searches hold as JSON; read, never written. */
export const LEGACY_JSON_PARAMS = { filters: 'gridFilters', sort: 'gridSort' } as const

export function readFlatFilters(
  params: URLSearchParams,
  prefix: string,
  columnIds: readonly string[],
  listLeaves: readonly string[],
): Record<string, unknown> | undefined {
  const flattened = [...params.entries()].filter(([key]) => key.startsWith(prefix))
  if (flattened.length === 0) return undefined

  const result: Record<string, unknown> = {}
  for (const [key, value] of flattened) {
    const path = key.slice(prefix.length).split('.')
    if (!path.length || !columnIds.includes(path[0] ?? '')) continue

    let current: Record<string, unknown> = result
    for (const segment of path.slice(0, -1)) {
      if (!isRecord(current[segment])) current[segment] = {}
      current = current[segment] as Record<string, unknown>
    }
    const leaf = path[path.length - 1]
    if (leaf === undefined) continue
    const previous = current[leaf]
    if (listLeaves.includes(leaf)) {
      current[leaf] = [...(Array.isArray(previous) ? previous : []), value]
    } else if (previous === undefined) {
      current[leaf] = value
    } else {
      current[leaf] = Array.isArray(previous) ? [...previous, value] : [previous, value]
    }
  }
  return result
}

export function writeFlatFilters(
  params: URLSearchParams,
  prefix: string,
  model: Record<string, unknown>,
) {
  for (const key of [...params.keys()]) {
    if (key.startsWith(prefix)) params.delete(key)
  }

  const flatten = (value: unknown, path: string[]) => {
    if (isRecord(value)) {
      for (const [key, nested] of Object.entries(value)) flatten(nested, [...path, key])
    } else if (Array.isArray(value)) {
      for (const item of value) flatten(item, path)
    } else if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      params.append(`${prefix}${path.join('.')}`, String(value))
    }
  }
  for (const [column, value] of Object.entries(model)) flatten(value, [column])
}

export function coerceNumberFilters(
  model: Record<string, unknown>,
  textColumns: readonly string[],
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(model).map(([column, value]) => {
      if (!isRecord(value) || textColumns.includes(column)) return [column, value]
      const next = { ...value }
      for (const key of ['filter', 'filterTo']) {
        const raw = next[key]
        if (typeof raw === 'string' && raw.trim() !== '') {
          const number = Number(raw)
          if (Number.isFinite(number)) next[key] = number
        }
      }
      return [column, next]
    }),
  )
}
