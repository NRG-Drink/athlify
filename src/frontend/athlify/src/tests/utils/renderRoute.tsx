import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RelayEnvironmentProvider } from 'react-relay'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { AuthContext, type AuthContextValue } from '../../auth/context'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { routes as appRoutes } from '../../routes'
import { createTestEnvironment, type Handler } from './relay'

export const defaultAuth: AuthContextValue = {
  isLoggedIn: true,
  login: async () => {},
  logout: async () => {},
  isLoading: false,
  bootstrapError: null,
  hasRole: () => false,
  userName: 'test',
}

const emptyGarage = {
  bikes: { nodes: [], pageInfo: { hasNextPage: false } },
  gadgets: { nodes: [], pageInfo: { hasNextPage: false } },
  inactiveCycles: { totalCount: 0 },
}
const emptyMaintenance = {
  maintenanceCycles: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } },
}

const emptyAnswers: Handler = (operation) => {
  if (operation === 'useDueMaintenanceCountQuery') return { data: { dueMaintenanceCycleCount: 0 } }
  if (operation === 'MaintenanceListQuery') return { data: emptyMaintenance }
  return { data: operation === 'GaragePageQuery' ? emptyGarage : {} }
}

export function renderRoute(
  initialPath: string,
  routes: RouteObject[] = appRoutes,
  authOverrides: Partial<AuthContextValue> = {},
  handler: Handler = () => undefined,
) {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  const user = userEvent.setup()
  const { environment, calls } = createTestEnvironment(
    (operation, variables) => handler(operation, variables) ?? emptyAnswers(operation, variables),
  )
  const result = render(
    <RelayEnvironmentProvider environment={environment}>
      <ChakraProviderAthlify>
        <AuthContext.Provider value={{ ...defaultAuth, ...authOverrides }}>
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </ChakraProviderAthlify>
    </RelayEnvironmentProvider>,
  )
  return { ...result, calls, router, user }
}
