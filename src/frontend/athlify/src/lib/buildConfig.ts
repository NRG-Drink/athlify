/** Returns a whole number of at least 1 from a build-time value, or the default, with a console warning, when it is missing or invalid. */
export function readPositiveInt(name: string, raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') {
    return fallback
  }
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 1) {
    console.warn(`[config] ${name}="${raw}" is not a whole number of at least 1; using ${fallback}.`)
    return fallback
  }
  return value
}

export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000
export const DEFAULT_GRID_PAGE_SIZE = 100
export const DEFAULT_CHART_PAGE_SIZE = 200

/** Milliseconds a GraphQL request may take; build-time `VITE_REQUEST_TIMEOUT_MS`. */
export const REQUEST_TIMEOUT_MS = readPositiveInt(
  'VITE_REQUEST_TIMEOUT_MS',
  import.meta.env.VITE_REQUEST_TIMEOUT_MS,
  DEFAULT_REQUEST_TIMEOUT_MS,
)

/** Rows per request of an infinite-scroll table; build-time `VITE_GRID_PAGE_SIZE`. Must not exceed `GraphQl__MaxPageSize`. */
export const GRID_PAGE_SIZE = readPositiveInt(
  'VITE_GRID_PAGE_SIZE',
  import.meta.env.VITE_GRID_PAGE_SIZE,
  DEFAULT_GRID_PAGE_SIZE,
)

/** Rows per request of a chart or dashboard read; build-time `VITE_CHART_PAGE_SIZE`. Must not exceed `GraphQl__MaxPageSize`. */
export const CHART_PAGE_SIZE = readPositiveInt(
  'VITE_CHART_PAGE_SIZE',
  import.meta.env.VITE_CHART_PAGE_SIZE,
  DEFAULT_CHART_PAGE_SIZE,
)
