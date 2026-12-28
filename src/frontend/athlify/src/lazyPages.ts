import { lazy } from 'react'

// Each page is its own chunk; the Suspense around the outlet in AppLayout shows the wait.
export const ActivitiesPage = lazy(() =>
  import('./features/activities/ActivitiesPage').then((module) => ({
    default: module.ActivitiesPage,
  })),
)
export const ActivitiesCalendarPage = lazy(() =>
  import('./features/activities/calendar/ActivitiesCalendarPage').then((module) => ({
    default: module.ActivitiesCalendarPage,
  })),
)
export const AdminUsersPage = lazy(() =>
  import('./features/admin-users/AdminUsersPage').then((module) => ({
    default: module.AdminUsersPage,
  })),
)
export const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
)
export const BodyStatsPage = lazy(() =>
  import('./features/body-stats/BodyStatsPage').then((module) => ({
    default: module.BodyStatsPage,
  })),
)
export const EventsPage = lazy(() =>
  import('./features/events/EventsPage').then((module) => ({ default: module.EventsPage })),
)
export const GaragePage = lazy(() =>
  import('./features/garage/GaragePage').then((module) => ({ default: module.GaragePage })),
)
export const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)
export const TagsAndTypesPage = lazy(() =>
  import('./features/settings/tags-and-types/TagsAndTypesPage').then((module) => ({
    default: module.TagsAndTypesPage,
  })),
)
