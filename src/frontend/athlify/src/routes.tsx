import { Navigate, type RouteObject } from 'react-router-dom'
import { NotFoundPage } from './app/NotFoundPage'
import { RouteErrorPage } from './app/RouteErrorPage'
import { AuthenticatedAppLayout, LoginRoute, SetupRoute } from './features/auth/AuthRoutes'
import { ActivitiesPage } from './features/activities/ActivitiesPage'
import { ActivitiesCalendarPage } from './features/activities/calendar/ActivitiesCalendarPage'
import { AdminRoute } from './features/admin-users/AdminRoute'
import { AdminUsersPage } from './features/admin-users/AdminUsersPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { BodyStatsPage } from './features/body-stats/BodyStatsPage'
import { EventsPage } from './features/events/EventsPage'
import { GaragePage } from './features/garage/GaragePage'
import { SettingsPage } from './features/settings/SettingsPage'
import { TagsAndTypesPage } from './features/settings/tags-and-types/TagsAndTypesPage'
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
