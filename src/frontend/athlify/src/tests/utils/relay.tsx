import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement, ReactNode } from 'react'
import { RelayEnvironmentProvider } from 'react-relay'
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
  type RouteObject,
} from 'react-router-dom'
import {
  Environment,
  Network,
  RecordSource,
  Store,
  type GraphQLSingularResponse,
  type RequestParameters,
  type Variables,
} from 'relay-runtime'
import { vi } from 'vitest'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

// Loosely typed on purpose: tests also return error payloads and never-settling promises.
export type Handler = (operation: string, variables: Variables) => unknown

/** A GraphQL response without data and with one error, identified like the server does: by code and field. */
export const graphqlError = (code: string, field?: string) => ({
  data: null,
  errors: [{ message: 'server text', extensions: { code, ...(field ? { field } : {}) } }],
})

/** A Relay environment whose network is a handler keyed by operation name, with call inspection. */
export function createTestEnvironment(handler: Handler) {
  const fetchFn = vi.fn(
    (request: RequestParameters, variables: Variables) =>
      handler(request.name, variables) as
        GraphQLSingularResponse | Promise<GraphQLSingularResponse>,
  )
  const environment = new Environment({
    network: Network.create(fetchFn),
    store: new Store(new RecordSource()),
  })
  /** The variables of every request of the named operation. */
  const calls = (operation: string) =>
    fetchFn.mock.calls
      .filter(([request]) => request.name === operation)
      .map(([, variables]) => variables)
  return { environment, fetchFn, calls }
}

export function renderWithRelay(
  ui: ReactElement,
  handler: Handler,
  {
    path = '/',
    routePath = '/',
    otherRoutes = [],
    testEnvironment,
  }: {
    path?: string
    routePath?: string
    otherRoutes?: RouteObject[]
    testEnvironment?: ReturnType<typeof createTestEnvironment>
  } = {},
) {
  const test = testEnvironment ?? createTestEnvironment(handler)
  const routes: RouteObject[] = [{ path: routePath, element: ui }, ...otherRoutes]
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const user = userEvent.setup()
  const result = render(
    <RelayEnvironmentProvider environment={test.environment}>
      <ChakraProviderAthlify>
        <RouterProvider router={router} />
      </ChakraProviderAthlify>
    </RelayEnvironmentProvider>,
  )
  return { ...result, ...test, router, user }
}

/** A `renderHook` wrapper with a test Relay environment and a memory router at `path`. */
export function relayHookWrapper(handler: Handler, { path = '/' }: { path?: string } = {}) {
  const test = createTestEnvironment(handler)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RelayEnvironmentProvider environment={test.environment}>
      <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
    </RelayEnvironmentProvider>
  )
  return { ...test, wrapper }
}
