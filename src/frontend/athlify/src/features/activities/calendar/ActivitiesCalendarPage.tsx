import { Box, Button, Flex, IconButton, Skeleton, Spinner, Stack } from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { useSearchParams } from 'react-router-dom'
import { useRememberedSearch } from '../../../components/useRememberedSearch'
import { Page, PageErrorState } from '../../../components/Page'
import { QueryBoundary } from '../../../components/QueryBoundary'
import { localeFor } from '../../../i18n/useFormat'
import { PageActions } from '../../../layouts/PageActions'
import { useDockedLayout } from '../../../layouts/useDockedLayout'
import { equipmentLabel } from '../../../lib/equipment'
import { dateFromKey, localDateKey } from '../../../lib/period'
import { useFetchKey } from '../../../relay/useFetchKey'
import { useRefetchOnFocus } from '../../../relay/useRefetchOnFocus'
import { hasActivityFilters, knownIds } from '../activityFilters'
import { ActivitiesViewToggle } from '../ActivitiesViewToggle'
import { ActivityCategoryFilters } from '../ActivityCategoryFilters'
import { defaultActivitySort } from '../activityQuery'
import {
  ACTIVITIES_CALENDAR_SEARCH_STORAGE_KEY,
  useActivityFilterState,
} from '../useActivityFilterState'
import { ActivityFormDialog } from '../ActivityFormDialog'
import {
  bikeOption,
  gadgetOption,
  selectionOptions,
  tagOption,
  typeOption,
} from '../activityPickerOptions'
import { CalendarMonthPicker } from './CalendarMonthPicker'
import { CalendarGrid, type CalendarGridHandle } from './CalendarGrid'
import {
  MONTH_PARAM,
  firstWeekOfMonth,
  parseMonth,
  shiftWeekKey,
  weekStartKey,
  weeksBetween,
  weeksFrom,
} from './calendarRange'
import { buildCalendarView, type CalendarActivity } from './calendarView'
import { fitnessRows, useCalendarData, type CalendarNode } from './useCalendarData'
import type { ActivitiesCalendarPageQuery } from './__generated__/ActivitiesCalendarPageQuery.graphql'

const pageQuery = graphql`
  query ActivitiesCalendarPageQuery {
    activityTypes(first: 200) {
      nodes {
        id
        name
        color
      }
      pageInfo {
        hasNextPage
      }
    }
    bikes(first: 200) {
      nodes {
        id
        uid
        hasPhoto
        brand
        model
        nickname
      }
    }
    gadgets(first: 200) {
      nodes {
        id
        uid
        hasPhoto
        brand
        model
        nickname
        purchaseDate
        deactivationDate
        bikes {
          id
        }
      }
    }
    tags(first: 200) {
      nodes {
        id
        name
        color
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`

const CALENDAR_HEIGHT = 'calc(100dvh - 17rem)'

function anchorFor(param: string | null, now: Date): { key: string } {
  const month = parseMonth(param, now)
  const sameMonth = month.year === now.getFullYear() && month.month === now.getMonth()
  return { key: sameMonth ? localDateKey(now) : localDateKey(new Date(month.year, month.month, 1)) }
}

function CalendarContent({ fetchKey }: { fetchKey: number }) {
  const { t, i18n } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const replaceParams = useCallback(
    (next: URLSearchParams) => setSearchParams(next, { replace: true }),
    [setSearchParams],
  )
  const options = useLazyLoadQuery<ActivitiesCalendarPageQuery>(
    pageQuery,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  useRefetchOnFocus(pageQuery)
  const known = useMemo(
    () => ({ typeIds: knownIds(options.activityTypes), tagIds: knownIds(options.tags) }),
    [options.activityTypes, options.tags],
  )
  const filterState = useActivityFilterState(
    searchParams,
    replaceParams,
    ACTIVITIES_CALENDAR_SEARCH_STORAGE_KEY,
    known,
  )
  const { query } = filterState
  const types = useMemo(
    () => options.activityTypes?.nodes?.map((type) => ({ id: type.id, label: type.name })) ?? [],
    [options.activityTypes],
  )
  const bikes = useMemo(
    () => options.bikes?.nodes?.map((item) => ({ id: item.id, label: equipmentLabel(item) })) ?? [],
    [options.bikes],
  )
  const tags = useMemo(
    () => options.tags?.nodes?.map((tag) => ({ id: tag.id, label: tag.name })) ?? [],
    [options.tags],
  )

  const pickerChoices = useMemo(
    () => ({
      types: selectionOptions(options.activityTypes?.nodes ?? [], [], typeOption),
      bikes: selectionOptions(options.bikes?.nodes ?? [], [], bikeOption),
      gadgets: selectionOptions(options.gadgets?.nodes ?? [], [], gadgetOption),
      tags: selectionOptions(options.tags?.nodes ?? [], [], tagOption),
    }),
    [options],
  )

  const todayKey = localDateKey(new Date())
  const [anchor, setAnchor] = useState(() => anchorFor(searchParams.get(MONTH_PARAM), new Date()))
  const [scrolledTo, setScrolledTo] = useState<{ anchor: object; week: string } | null>(null)
  const grid = useRef<CalendarGridHandle>(null)

  const [refreshKey, setRefreshKey] = useState(0)
  const reload = useCallback(() => setRefreshKey((key) => key + 1), [])
  const [editing, setEditing] = useState<CalendarNode | null>(null)

  const calendarQuery = useMemo(
    () => ({ ...query, fromFilter: '', toFilter: '', sort: defaultActivitySort }),
    [query],
  )
  const data = useCalendarData(calendarQuery, anchor, refreshKey)
  const loaded = data.state.status === 'ready' ? data.state.window : null

  const weeks = useMemo(
    () =>
      loaded
        ? weeksFrom(
            loaded.first,
            weeksBetween(loaded.first, weekStartKey(dateFromKey(loaded.last))) + 1,
          )
        : [],
    [loaded],
  )
  const view = useMemo(() => {
    if (!loaded) return null
    const rows: CalendarActivity[] = [...loaded.activities.values()].map((node) => ({
      id: node.id,
      date: new Date(node.date),
      time: node.time,
      distance: node.distance,
      elevationGain: node.elevationGain ?? null,
      tss: node.tss ?? null,
    }))
    return buildCalendarView(weeks, rows, fitnessRows(loaded), new Date())
  }, [loaded, weeks])

  const anchorWeek = weekStartKey(dateFromKey(anchor.key))
  const visibleWeek = scrolledTo?.anchor === anchor ? scrolledTo.week : anchorWeek
  const firstLoaded = loaded?.first
  useEffect(() => {
    if (firstLoaded === undefined) return
    grid.current?.scrollToWeek(anchorWeek)
    // Only a new anchor scrolls; weeks added at the edges keep the position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, firstLoaded === undefined])

  const jumpTo = (week: string, anchorKey: string) => {
    if (weeks.some((item) => item.key === week)) grid.current?.scrollToWeek(week, true)
    else setAnchor({ key: anchorKey })
  }
  const goToday = () => jumpTo(weekStartKey(new Date()), todayKey)
  const goToMonth = (year: number, month: number) => {
    const week = firstWeekOfMonth(year, month)
    jumpTo(week, week)
  }

  const thursday = dateFromKey(shiftWeekKey(visibleWeek, 0))
  thursday.setDate(thursday.getDate() + 3)
  const monthLabel = new Intl.DateTimeFormat(localeFor(i18n.language), {
    month: 'long',
    year: 'numeric',
  }).format(thursday)

  const filtered =
    hasActivityFilters(query.filters) ||
    Object.keys(query.gridFilters).length > 0 ||
    Boolean(query.quickFilter)

  return (
    <Stack gap="3">
      <Flex
        align="center"
        gap="4"
        justify="space-between"
        overflowX="auto"
        bg="bg.panel"
        borderWidth="1px"
        borderColor="border"
        borderRadius="l3"
        px="4"
        py="2.5"
      >
        <Flex align="center" gap="2" flexShrink="0">
          <CalendarMonthPicker label={monthLabel} current={thursday} onPick={goToMonth} />
          <Button size="sm" variant="outline" flexShrink="0" onClick={goToday}>
            {t('activities.calendar.today')}
          </Button>
          <IconButton
            size="sm"
            variant="ghost"
            flexShrink="0"
            aria-label={t('activities.calendar.previous')}
            onClick={() => grid.current?.scrollByWeeks(-1)}
          >
            <LuChevronLeft />
          </IconButton>
          <IconButton
            size="sm"
            variant="ghost"
            flexShrink="0"
            aria-label={t('activities.calendar.next')}
            onClick={() => grid.current?.scrollByWeeks(1)}
          >
            <LuChevronRight />
          </IconButton>
        </Flex>
        <ActivityCategoryFilters
          quickFilter={filterState.quickFilter}
          filters={filterState.currentQuery.filters}
          types={types}
          bikes={bikes}
          tags={tags}
          active={filtered}
          onQuickFilterChange={filterState.onQuickFilterChange}
          onFilterChange={filterState.onActivityFilterChange}
          onReset={filterState.onResetCategoryFilters}
        />
      </Flex>
      {data.state.status === 'loading' && (
        <Skeleton
          h={CALENDAR_HEIGHT}
          minH="28rem"
          role="status"
          aria-busy="true"
          aria-label={t('page.loading')}
        />
      )}
      {data.state.status === 'failed' && (
        <Flex minH={CALENDAR_HEIGHT} align="start">
          <PageErrorState message={t('activities.calendar.loadFailed')} onRetry={data.retry} />
        </Flex>
      )}
      {loaded && view && (
        <Box position="relative">
          <CalendarGrid
            ref={grid}
            weeks={weeks}
            view={view}
            activities={loaded.activities}
            todayKey={todayKey}
            onOpen={setEditing}
            onVisibleWeek={(week) => setScrolledTo({ anchor, week })}
            onNearTop={() => data.extend('up')}
            onNearBottom={() => data.extend('down')}
          />
          {data.loadingMore && (
            <Flex
              role="status"
              position="absolute"
              bottom="3"
              insetStart="50%"
              transform="translateX(-50%)"
              align="center"
              gap="2"
              bg="bg.panel"
              borderWidth="1px"
              borderRadius="full"
              px="3"
              py="1"
              fontSize="xs"
            >
              <Spinner size="xs" />
              {t('page.loading')}
            </Flex>
          )}
        </Box>
      )}
      {editing && (
        <ActivityFormDialog
          key={editing.id}
          activity={editing}
          types={pickerChoices.types}
          bikes={pickerChoices.bikes}
          gadgets={pickerChoices.gadgets}
          mountable={options.gadgets?.nodes ?? []}
          tags={pickerChoices.tags}
          onClose={() => setEditing(null)}
          onSaved={reload}
          onDeleted={reload}
        />
      )}
    </Stack>
  )
}

export function ActivitiesCalendarPage() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  const restored = useRememberedSearch(ACTIVITIES_CALENDAR_SEARCH_STORAGE_KEY)
  const docked = useDockedLayout()
  const viewToggle = <ActivitiesViewToggle current="calendar" />
  return (
    <Page title={t('nav.activities')} hideTitle actions={docked ? undefined : viewToggle}>
      {docked && <PageActions slot="header">{viewToggle}</PageActions>}
      <QueryBoundary
        onRetry={retry}
        fallback={
          <Skeleton h="48rem" role="status" aria-busy="true" aria-label={t('page.loading')} />
        }
        errorMessage={t('activities.loadFailed')}
      >
        {restored ? (
          <CalendarContent fetchKey={fetchKey} />
        ) : (
          <Skeleton h="48rem" role="status" aria-busy="true" aria-label={t('page.loading')} />
        )}
      </QueryBoundary>
    </Page>
  )
}
