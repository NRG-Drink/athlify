import {
  Button,
  DatePicker,
  Heading,
  parseDate as toCalendarDate,
  Portal,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown } from 'react-icons/lu'
import { localeFor } from '../../../i18n/useFormat'

interface Props {
  /** The month in view, as the heading shows it. */
  label: string
  /** A day of the month in view. */
  current: Date
  onPick: (year: number, month: number) => void
}

/** The month heading of the calendar; it opens a month picker that jumps to the chosen month. */
export function CalendarMonthPicker({ label, current, onPick }: Props) {
  const { t, i18n } = useTranslation()
  return (
    <DatePicker.Root
      value={[toCalendarDate(new Date(current.getFullYear(), current.getMonth(), 1))]}
      onValueChange={(details) => {
        const [next] = details.value
        if (next) onPick(next.year, next.month - 1)
      }}
      locale={localeFor(i18n.language)}
      defaultView="month"
      minView="month"
      lazyMount
      unmountOnExit
      positioning={{ placement: 'bottom-start' }}
      width="auto"
      flexShrink="0"
    >
      <DatePicker.Control border="0" p="0" minH="0" width="auto" flexShrink="0">
        <Heading as="h2" size="lg" me="1" flexShrink="0" whiteSpace="nowrap" aria-live="polite">
          <DatePicker.Trigger asChild>
            <Button
              variant="ghost"
              size="md"
              px="2"
              fontSize="inherit"
              fontWeight="inherit"
              minW="max-content"
              aria-label={t('activities.calendar.pickMonth', { month: label })}
            >
              {label}
              <LuChevronDown aria-hidden />
            </Button>
          </DatePicker.Trigger>
        </Heading>
      </DatePicker.Control>
      <Portal>
        <DatePicker.Positioner>
          <DatePicker.Content>
            <DatePicker.View view="month">
              <DatePicker.Header />
              <DatePicker.MonthTable />
            </DatePicker.View>
            <DatePicker.View view="year">
              <DatePicker.Header />
              <DatePicker.YearTable />
            </DatePicker.View>
          </DatePicker.Content>
        </DatePicker.Positioner>
      </Portal>
    </DatePicker.Root>
  )
}
