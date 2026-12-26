/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the API when the frontend is not served by it. */
  readonly VITE_API_URL?: string
  readonly VITE_GRAPHQL_ENDPOINT?: string
  /** Request timeout in milliseconds (default 15000). */
  readonly VITE_REQUEST_TIMEOUT_MS?: string
  /** Rows per request of a table (default 100). */
  readonly VITE_GRID_PAGE_SIZE?: string
  /** Rows per request of a chart or dashboard read (default 200). */
  readonly VITE_CHART_PAGE_SIZE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
