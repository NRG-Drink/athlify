import { Navigate, type RouteObject } from 'react-router-dom'
import { NotFoundPage } from './app/NotFoundPage'
import { RouteErrorPage } from './app/RouteErrorPage'
import { AuthenticatedAppLayout, LoginRoute, SetupRoute } from './features/auth/AuthRoutes'
import { AdminRoute } from './features/admin-users/AdminRoute'
import {
  ActivitiesCalendarPage,
  ActivitiesPage,
  AdminUsersPage,
  BodyStatsPage,
  DashboardPage,
  EventsPage,
  GaragePage,
  SettingsPage,
  TagsAndTypesPage,
} from './lazyPages'
import { paths } from './navigation/paths'

// https://reactrouter.com/start/data/route-object
export const routes: RouteObject[] = [
  { path: paths.login, element: <LoginRoute /> },
  { path: paths.setup, element: <SetupRoute /> },
  {
    path: paths.root,
    element: <AuthenticatedAppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to={paths.dashboard} replace /> },
      { path: paths.dashboard, element: <DashboardPage /> },
      { path: paths.activities, element: <ActivitiesPage /> },
      { path: paths.activitiesCalendar, element: <ActivitiesCalendarPage /> },
      { path: paths.garage, element: <GaragePage /> },
      { path: paths.garageShowroom, element: <GaragePage /> },
      { path: paths.bodyStats, element: <BodyStatsPage /> },
      { path: paths.events, element: <EventsPage /> },
      { path: paths.settings, element: <SettingsPage /> },
      { path: paths.tagsAndTypes, element: <TagsAndTypesPage /> },
      {
        path: paths.adminUsers,
        element: (
          <AdminRoute>
            <AdminUsersPage />
          </AdminRoute>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
