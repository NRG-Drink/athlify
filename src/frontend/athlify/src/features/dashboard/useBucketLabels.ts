import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { localeFor } from '../../i18n/useFormat'
import { isoWeek, type ChartGrouping } from '../../lib/aggregate'
import { formatDate, formatDayMonth } from '../../lib/dates'

const shortYear = (date: Date) => String(date.getFullYear() % 100).padStart(2, '0')

export interface BucketLabels {
  /** Short label for the chart axis; `withYear` adds the year when the range spans several. */
  axis: (start: Date, grouping: ChartGrouping, withYear: boolean) => string
  /** Full label for the table and tooltips. */
  full: (start: Date, grouping: ChartGrouping) => string
}

/** Labels of a bucket by its first day, in the active UI language. */
export function useBucketLabels(): BucketLabels {
  const { t, i18n } = useTranslation()
  return useMemo(() => {
    const locale = localeFor(i18n.language)
    const hour = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:00`
    const month = new Intl.DateTimeFormat(locale, { month: 'short' })
    const monthYear = new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit' })
    const longMonth = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
    return {
      axis: (start, grouping, withYear) => {
        switch (grouping) {
          case 'hour':
            return `${formatDayMonth(start)} ${hour(start)}`
          case 'day':
            return withYear ? `${formatDayMonth(start)}${shortYear(start)}` : formatDayMonth(start)
          case 'week': {
            const { week, year } = isoWeek(start)
            return withYear
              ? t('dashboard.grouping.weekShortYear', {
                  week,
                  year: String(year % 100).padStart(2, '0'),
                })
              : t('dashboard.grouping.weekShort', { week })
          }
          case 'month':
            return (withYear ? monthYear : month).format(start)
          case 'year':
            return String(start.getFullYear())
        }
      },
      full: (start, grouping) => {
        switch (grouping) {
          case 'hour':
            return `${formatDate(start)}, ${hour(start)}–${hour(new Date(start.getTime() + 3_600_000))}`
          case 'day':
            return formatDate(start)
          case 'week': {
            const { week, year } = isoWeek(start)
            return t('dashboard.grouping.weekLong', { week, year })
          }
          case 'month':
            return longMonth.format(start)
          case 'year':
            return String(start.getFullYear())
        }
      },
    }
  }, [i18n.language, t])
}
