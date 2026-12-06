import { Box, chakra, Flex, Grid, Text } from '@chakra-ui/react'
import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type Ref,
} from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike } from 'react-icons/lu'
import { useFormat } from '../../../i18n/useFormat'
import { isoWeek } from '../../../lib/aggregate'
import { formatDuration, enumLabel } from '../activityFormatting'
import type { CalendarDay, CalendarWeek } from './calendarRange'
import type { CalendarView, WeekSummary } from './calendarView'
import type { CalendarNode } from './useCalendarData'

const weekdayKeys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const

const COLUMNS = 'repeat(7, minmax(8rem, 1fr)) minmax(13rem, 1.2fr)'
const WEEK_MIN_HEIGHT = '9.5rem'
const DAY_MAX_HEIGHT = '16rem'
/** Loading starts when this many viewport heights of weeks are left before an edge. */
const EDGE_VIEWPORTS = 2
const MIN_EDGE = 1200

export interface CalendarGridHandle {
  /** Scrolls the week with the given Monday key to the top. */
  scrollToWeek: (weekKey: string, smooth?: boolean) => void
  /** Scrolls by whole weeks; negative values scroll up. */
  scrollByWeeks: (weeks: number) => void
}

interface GridProps {
  weeks: readonly CalendarWeek[]
  view: CalendarView
  activities: ReadonlyMap<string, CalendarNode>
  todayKey: string
  onOpen: (activity: CalendarNode) => void
  /** The Monday key of the week at the top of the scroll area changed. */
  onVisibleWeek: (weekKey: string) => void
  onNearTop: () => void
  onNearBottom: () => void
  ref?: Ref<CalendarGridHandle>
}

function ActivityCard({ activity, onOpen }: { activity: CalendarNode; onOpen: () => void }) {
  const { t } = useTranslation()
  const format = useFormat()
  const date = new Date(activity.date)
  const type = enumLabel(t, 'types', activity.type)
  const title = activity.name?.trim() || activity.description?.trim() || type
  return (
    <chakra.button
      type="button"
      onClick={onOpen}
      aria-label={t('activities.calendar.cardLabel', {
        date: format.date(date),
        type,
        description: activity.name?.trim() || activity.description || '',
      })}
      textAlign="start"
      bg="bg.muted"
      borderRadius="l2"
      px="2"
      py="1.5"
      cursor="pointer"
      _hover={{ bg: 'bg.emphasized' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'colorPalette.solid' }}
    >
      <Flex align="center" gap="1.5" color="fg.muted" fontSize="xs" minW="0">
        <Box color="colorPalette.fg" flexShrink="0" aria-hidden>
          <LuBike />
        </Box>
        <Text truncate>{title}</Text>
      </Flex>
      <Text fontSize="xs" fontWeight="semibold" mt="1">
        {formatDuration(activity.time)}
      </Text>
      <Text fontSize="xs" fontWeight="semibold">
        {format.number(activity.distance, 1)} {t('activities.units.distance')}
      </Text>
      {activity.tss != null && (
        <Text fontSize="xs" fontWeight="semibold">
          {format.number(activity.tss, 0)} {t('activities.columns.tss')}
        </Text>
      )}
    </chakra.button>
  )
}

function DayCell({
  day,
  activities,
  today,
  onOpen,
}: {
  day: CalendarDay
  activities: readonly CalendarNode[]
  today: boolean
  onOpen: (activity: CalendarNode) => void
}) {
  const { t, i18n } = useTranslation()
  const format = useFormat()
  const number =
    day.date.getDate() === 1
      ? new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' }).format(day.date)
      : String(day.date.getDate())
  return (
    <Flex
      role="group"
      aria-label={t('activities.calendar.dayLabel', {
        date: format.date(day.date),
        count: activities.length,
      })}
      aria-current={today ? 'date' : undefined}
      direction="column"
      minW="0"
      borderEndWidth="1px"
      borderColor="border"
      bg={day.date.getMonth() % 2 === 1 ? 'bg.subtle' : undefined}
    >
      <Text
        fontSize="xs"
        px="2"
        pt="1"
        fontWeight={today ? 'bold' : 'normal'}
        color={today ? 'colorPalette.fg' : 'fg.muted'}
      >
        {today ? (
          <Box
            as="span"
            bg="colorPalette.solid"
            color="colorPalette.contrast"
            borderRadius="full"
            px="1.5"
            py="0.5"
          >
            {number}
          </Box>
        ) : (
          number
        )}
      </Text>
      <Flex
        direction="column"
        gap="1"
        p="1"
        flex="1"
        minH="0"
        maxH={DAY_MAX_HEIGHT}
        overflowY="auto"
        tabIndex={activities.length > 0 ? 0 : undefined}
        role={activities.length > 0 ? 'region' : undefined}
        aria-label={
          activities.length > 0
            ? t('activities.calendar.activitiesOf', { date: format.date(day.date) })
            : undefined
        }
      >
        {activities.map((activity) => (
          <ActivityCard key={activity.id} activity={activity} onOpen={() => onOpen(activity)} />
        ))}
      </Flex>
    </Flex>
  )
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <Flex justify="space-between" gap="2" fontSize="xs">
      <Text as="dt" color="fg.muted">
        {label}
      </Text>
      <Text as="dd" fontWeight="medium" textAlign="end">
        {value}
      </Text>
    </Flex>
  )
}

type FitnessColor = 'chart.ctl' | 'chart.atl' | 'chart.tsb'

function FitnessTile({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color: FitnessColor
}) {
  return (
    <Flex
      direction="column"
      align="center"
      gap="0"
      py="1"
      borderRadius="md"
      borderWidth="1px"
      borderColor={`${color}/40`}
    >
      <Text as="dt" fontSize="xs" fontWeight="semibold" color={color}>
        {label}
      </Text>
      <Text as="dd" m="0" textStyle="kpiSmall" color={color}>
        {value}
      </Text>
    </Flex>
  )
}

function WeekSummaryCell({ week, summary }: { week: CalendarWeek; summary: WeekSummary }) {
  const { t } = useTranslation()
  const format = useFormat()
  const fitness = (value: number | undefined) =>
    value === undefined ? '—' : format.number(value, 0)
  return (
    <Box
      role="group"
      aria-label={t('activities.calendar.summaryLabel', { date: format.date(week.days[0].date) })}
      p="2"
    >
      <Text fontSize="md" color="fg.muted" mb="2">
        {t('activities.calendar.weekNumber', { number: isoWeek(week.days[0].date).week })}
      </Text>
      <Grid as="dl" templateColumns="repeat(3, 1fr)" gap="1" m="0" mb="3">
        <FitnessTile
          label={t('activities.calendar.fitness')}
          value={fitness(summary.fitness?.ctl)}
          color="chart.ctl"
        />
        <FitnessTile
          label={t('activities.calendar.fatigue')}
          value={fitness(summary.fitness?.atl)}
          color="chart.atl"
        />
        <FitnessTile
          label={t('activities.calendar.form')}
          value={fitness(summary.fitness?.tsb)}
          color="chart.tsb"
        />
      </Grid>
      <Flex as="dl" direction="column" gap="1" m="0">
        <SummaryItem
          label={t('activities.calendar.time')}
          value={`${formatDuration(summary.time)} ${t('activities.units.duration')}`}
        />
        <SummaryItem
          label={t('activities.columns.distance')}
          value={`${format.number(summary.distance, 1)} ${t('activities.units.distance')}`}
        />
        <SummaryItem
          label={t('activities.columns.tss')}
          value={`${format.number(summary.tss, 0)} TSS`}
        />
        <SummaryItem
          label={t('activities.columns.elevationGain')}
          value={`${format.number(summary.elevationGain, 0)} ${t('activities.units.elevation')}`}
        />
      </Flex>
    </Box>
  )
}

interface WeekRowProps {
  week: CalendarWeek
  summary: WeekSummary
  days: readonly (readonly CalendarNode[])[]
  todayKey: string
  onOpen: (activity: CalendarNode) => void
}

const sameList = (a: readonly CalendarNode[], b: readonly CalendarNode[]) =>
  a.length === b.length && a.every((node, index) => node === b[index])

const sameSummary = (a: WeekSummary, b: WeekSummary) =>
  a.time === b.time &&
  a.distance === b.distance &&
  a.tss === b.tss &&
  a.elevationGain === b.elevationGain &&
  a.fitness?.ctl === b.fitness?.ctl &&
  a.fitness?.atl === b.fitness?.atl &&
  a.fitness?.tsb === b.fitness?.tsb

/** A week only renders again when its own activities, summary or today marker change. */
const WeekRow = memo(
  function WeekRow({ week, summary, days, todayKey, onOpen }: WeekRowProps) {
    return (
      <Grid
        data-week={week.key}
        templateColumns={COLUMNS}
        minH={WEEK_MIN_HEIGHT}
        borderBottomWidth="1px"
        borderColor="border"
      >
        {week.days.map((day, index) => (
          <DayCell
            key={day.key}
            day={day}
            today={day.key === todayKey}
            activities={days[index]}
            onOpen={onOpen}
          />
        ))}
        <WeekSummaryCell week={week} summary={summary} />
      </Grid>
    )
  },
  (a, b) =>
    a.week.key === b.week.key &&
    a.todayKey === b.todayKey &&
    a.onOpen === b.onOpen &&
    sameSummary(a.summary, b.summary) &&
    a.days.every((list, index) => sameList(list, b.days[index])),
)

/**
 * Weeks as rows, Monday first, with the week's summary as the eighth column. The area scrolls
 * without end: the parent adds weeks at the edges, and the position stays where it was.
 */
export function CalendarGrid({
  weeks,
  view,
  activities,
  todayKey,
  onOpen,
  onVisibleWeek,
  onNearTop,
  onNearBottom,
  ref,
}: GridProps) {
  const { t } = useTranslation()
  const scroller = useRef<HTMLDivElement>(null)
  const header = useRef<HTMLDivElement>(null)
  const top = useRef<{ key: string; offset: number } | null>(null)
  const lastVisible = useRef<string | null>(null)

  const weekElement = useCallback(
    (key: string) => scroller.current?.querySelector<HTMLElement>(`[data-week="${key}"]`) ?? null,
    [],
  )
  const headerHeight = () => header.current?.offsetHeight ?? 0

  useImperativeHandle(
    ref,
    () => ({
      scrollToWeek: (key, smooth = false) => {
        const element = weekElement(key)
        const area = scroller.current
        if (!element || !area) return
        const target = element.offsetTop - headerHeight()
        if (smooth && typeof area.scrollTo === 'function')
          area.scrollTo({ top: target, behavior: 'smooth' })
        else area.scrollTop = target
      },
      scrollByWeeks: (count) => {
        const area = scroller.current
        const current = top.current && weekElement(top.current.key)
        if (!area || !current) return
        const height = current.offsetHeight
        const target = area.scrollTop + count * height
        if (typeof area.scrollTo === 'function') area.scrollTo({ top: target, behavior: 'smooth' })
        else area.scrollTop = target
      },
    }),
    [weekElement],
  )

  const firstKey = weeks[0].key
  useLayoutEffect(() => {
    const area = scroller.current
    const anchor = top.current
    const element = anchor && weekElement(anchor.key)
    if (area && anchor && element)
      area.scrollTop = element.offsetTop - headerHeight() - anchor.offset
  }, [firstKey, weekElement])

  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  const onScroll = () => {
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      measure()
    })
  }

  const measure = () => {
    const area = scroller.current
    if (!area) return
    const limit = area.scrollTop + headerHeight()
    const rows = Array.from(area.querySelectorAll<HTMLElement>('[data-week]'))
    const visible = rows.find((row) => row.offsetTop + row.offsetHeight > limit)
    if (visible) {
      const key = visible.dataset.week!
      top.current = { key, offset: visible.offsetTop - limit }
      if (lastVisible.current !== key) {
        lastVisible.current = key
        onVisibleWeek(key)
      }
    }
    const edge = Math.max(MIN_EDGE, area.clientHeight * EDGE_VIEWPORTS)
    if (area.scrollTop < edge) onNearTop()
    if (area.scrollHeight - area.scrollTop - area.clientHeight < edge) onNearBottom()
  }

  return (
    <Box
      ref={scroller}
      onScroll={onScroll}
      overflow="auto"
      h="calc(100dvh - 17rem)"
      minH="28rem"
      role="region"
      aria-label={t('activities.calendar.title')}
      tabIndex={0}
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
      bg="bg.panel"
    >
      <Box minW="72rem">
        <Grid
          ref={header}
          templateColumns={COLUMNS}
          position="sticky"
          top="0"
          zIndex="1"
          bg="bg.panel"
          borderBottomWidth="1px"
          borderColor="border"
          aria-hidden
        >
          {weekdayKeys.map((key) => (
            <Text key={key} fontSize="xs" color="fg.muted" fontWeight="medium" px="2" py="1.5">
              {t(`activities.calendar.weekdays.${key}`)}
            </Text>
          ))}
          <Text fontSize="xs" color="fg.muted" fontWeight="medium" px="2" py="1.5">
            {t('activities.calendar.summary')}
          </Text>
        </Grid>
        {weeks.map((week) => (
          <WeekRow
            key={week.key}
            week={week}
            summary={view.summaries.get(week.key)!}
            days={week.days.map((day) =>
              (view.byDay.get(day.key) ?? []).flatMap((item) => {
                const node = activities.get(item.id)
                return node ? [node] : []
              }),
            )}
            todayKey={todayKey}
            onOpen={onOpen}
          />
        ))}
      </Box>
    </Box>
  )
}
