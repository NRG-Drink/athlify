import { paths } from '../../navigation/paths'

export type ActivitiesView = 'table' | 'calendar'

/** The page of each view of the activities. */
export const activitiesViewPaths: Record<ActivitiesView, string> = {
  table: paths.activities,
  calendar: paths.activitiesCalendar,
}

const STORAGE_KEY = 'athlify.activities.lastView.v1'

export function rememberActivitiesView(view: ActivitiesView) {
  try {
    window.localStorage.setItem(STORAGE_KEY, view)
  } catch (error) {
    console.error('Could not remember the activities view.', error)
  }
}

function rememberedViewPath() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'calendar'
      ? activitiesViewPaths.calendar
      : activitiesViewPaths.table
  } catch {
    return activitiesViewPaths.table
  }
}

export function activitiesEntryPath(pathname: string) {
  return Object.values(activitiesViewPaths).includes(pathname) ? pathname : rememberedViewPath()
}
