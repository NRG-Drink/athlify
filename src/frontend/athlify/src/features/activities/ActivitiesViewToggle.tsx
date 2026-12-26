import { Button, Flex } from '@chakra-ui/react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendar, LuPanelsTopLeft } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router-dom'
import { LEGACY_JSON_PARAMS } from '../../components/ag-grid/flatFilterParams'
import { ACTIVITY_FILTER_PREFIX } from './activityQuery'
import { activityFilterFields } from './activityFilters'
import {
  activitiesViewPaths,
  rememberActivitiesView,
  type ActivitiesView,
} from './lastActivitiesView'

/** The URL parameters both views understand; the others (dates, sort, month) belong to one view. */
const sharedFilterParams = [...Object.keys(activityFilterFields), 'q', LEGACY_JSON_PARAMS.filters]

const viewIcons = { table: LuPanelsTopLeft, calendar: LuCalendar }

export function ActivitiesViewToggle({ current }: { current: ActivitiesView }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { search } = useLocation()

  useEffect(() => rememberActivitiesView(current), [current])

  const open = (view: ActivitiesView) => {
    if (view === current) return
    const source = new URLSearchParams(search)
    const next = new URLSearchParams()
    for (const [key, value] of source) {
      if (sharedFilterParams.includes(key) || key.startsWith(ACTIVITY_FILTER_PREFIX)) {
        next.append(key, value)
      }
    }
    const query = next.toString()
    navigate(query ? `${activitiesViewPaths[view]}?${query}` : activitiesViewPaths[view])
  }

  return (
    <Flex role="group" aria-label={t('activities.view.label')} gap="1">
      {(['table', 'calendar'] as const).map((view) => {
        const label = t(`activities.view.${view}`)
        const ViewIcon = viewIcons[view]
        return (
          <Button
            key={view}
            size="xs"
            h={{ base: '9', sm: '8' }}
            minW="8"
            px="0"
            variant={view === current ? 'solid' : 'outline'}
            aria-pressed={view === current}
            aria-label={label}
            title={label}
            onClick={() => open(view)}
          >
            <ViewIcon aria-hidden />
          </Button>
        )
      })}
    </Flex>
  )
}
