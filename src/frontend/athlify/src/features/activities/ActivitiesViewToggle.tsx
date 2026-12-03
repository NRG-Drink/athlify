import { Button, Flex } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { ACTIVITY_GRID_FILTERS_PARAM } from './activityQuery'
import { activityFilterFields } from './activityFilters'
import { paths } from '../../navigation/paths'

export type ActivitiesView = 'table' | 'calendar'

/** The URL parameters both views understand; the others (dates, sort, month) belong to one view. */
const sharedFilterParams = [
  ...Object.keys(activityFilterFields),
  'q',
  ACTIVITY_GRID_FILTERS_PARAM,
]

const viewPaths: Record<ActivitiesView, string> = {
  table: paths.activities,
  calendar: paths.activitiesCalendar,
}

export function ActivitiesViewToggle({ current }: { current: ActivitiesView }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { search } = useLocation()

  const open = (view: ActivitiesView) => {
    if (view === current) return
    const source = new URLSearchParams(search)
    const next = new URLSearchParams()
    for (const key of sharedFilterParams) {
      for (const value of source.getAll(key)) next.append(key, value)
    }
    const query = next.toString()
    navigate(query ? `${viewPaths[view]}?${query}` : viewPaths[view])
  }

  return (
    <Flex role="group" aria-label={t('activities.view.label')} gap="1">
      {(['table', 'calendar'] as const).map((view) => (
        <Button
          key={view}
          size="xs"
          variant={view === current ? 'solid' : 'outline'}
          aria-pressed={view === current}
          onClick={() => open(view)}
        >
          {t(`activities.view.${view}`)}
        </Button>
      ))}
    </Flex>
  )
}
