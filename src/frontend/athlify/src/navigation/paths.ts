export const paths = {
  root: '/',
  login: '/login',
  setup: '/setup',
  dashboard: '/dashboard',
  activities: '/activities',
  activitiesCalendar: '/activities/calendar',
  garage: '/garage',
  garageShowroom: '/garage/showroom',
  bodyStats: '/body-stats',
  events: '/events',
  settings: '/settings',
  tagsAndTypes: '/settings/tags-and-types',
  adminUsers: '/admin/users',
} as const

export const garageEquipmentPath = (equipmentId: string) =>
  `${paths.garageShowroom}?equipment=${encodeURIComponent(equipmentId)}`

export const garageMaintenancePath = (equipmentId: string) =>
  `${garageEquipmentPath(equipmentId)}&section=maintenance`
