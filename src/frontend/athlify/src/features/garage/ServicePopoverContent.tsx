import {
  Button,
  DatePicker,
  Flex,
  parseDate as toCalendarDate,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { localeFor, useFormat } from '../../i18n/useFormat'
import { localDateKey } from '../../lib/period'
import { nextDueDate } from './maintenance'
import type { MaintenanceCycle } from './garageTypes'

interface ServicePopoverContentProps {
  cycle: MaintenanceCycle
  busy: boolean
  onCancel: () => void
  /** Receives the service day as `YYYY-MM-DD`. */
  onSave: (date: string) => void
}

const daysAgo = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return localDateKey(date)
}

export function ServicePopoverContent({
  cycle,
  busy,
  onCancel,
  onSave,
}: ServicePopoverContentProps) {
  const { t, i18n } = useTranslation()
  const format = useFormat()
  const [today] = useState(() => daysAgo(0))
  const [date, setDate] = useState(today)
  const [focused, setFocused] = useState(today)
  const pick = (next: string) => {
    setDate(next)
    setFocused(next)
  }
  const due = nextDueDate(date, cycle.intervalDays)
  const next = [
    due && t('garage.maintenance.nextDueDate', { date: format.date(due) }),
    cycle.intervalDistance != null &&
      t('garage.maintenance.nextDueDistance', {
        value: format.number(cycle.intervalDistance, 0),
      }),
  ]
    .filter(Boolean)
    .join(` ${t('garage.maintenance.or')} `)
  const quick = [
    { label: t('garage.maintenance.today'), value: today },
    { label: t('garage.maintenance.yesterday'), value: daysAgo(1) },
  ]

  return (
    <Stack gap="3">
      <Flex gap="2">
        {quick.map(({ label, value }) => (
          <Button
            key={label}
            size="sm"
            flex="1"
            variant={date === value ? 'solid' : 'outline'}
            aria-pressed={date === value}
            onClick={() => pick(value)}
          >
            {label}
          </Button>
        ))}
      </Flex>
      <DatePicker.Root
        inline
        value={[toCalendarDate(date)]}
        focusedValue={toCalendarDate(focused)}
        onFocusChange={({ focusedValue }) => setFocused(focusedValue.toString())}
        onValueChange={({ value }) => {
          if (value[0]) pick(value[0].toString())
        }}
        max={toCalendarDate(today)}
        locale={localeFor(i18n.language)}
        startOfWeek={1}
      >
        <DatePicker.Content unstyled>
          <DatePicker.View view="day">
            <DatePicker.Header />
            <DatePicker.DayTable />
          </DatePicker.View>
          <DatePicker.View view="month">
            <DatePicker.Header />
            <DatePicker.MonthTable />
          </DatePicker.View>
          <DatePicker.View view="year">
            <DatePicker.Header />
            <DatePicker.YearTable />
          </DatePicker.View>
        </DatePicker.Content>
      </DatePicker.Root>
      <Text textStyle="sm" color="fg.muted">
        {t('garage.maintenance.nextDue', { value: next })}
      </Text>
      <Flex gap="2" justify="flex-end">
        <Button size="sm" variant="ghost" onClick={onCancel}>
          {t('garage.maintenance.cancelService')}
        </Button>
        <Button size="sm" loading={busy} onClick={() => onSave(date)}>
          {t('form.save')}
        </Button>
      </Flex>
    </Stack>
  )
}
