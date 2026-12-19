import { useTranslation } from 'react-i18next'
import { useFormat } from '../../i18n/useFormat'
import { dateFromKey, localDateKey, yearStartKey } from '../../lib/period'
import { isRelativeDate } from '../../lib/relativeDate'

/** The date range of a grid page in a few words, as its chip shows it. */
export function usePeriodValue(from: string, to: string) {
  const { t } = useTranslation()
  const format = useFormat()
  const text = (value: string) => (isRelativeDate(value) ? value : format.date(dateFromKey(value)))
  const now = new Date()

  if (from === yearStartKey(now) && (to === '' || to === localDateKey(now))) {
    return t('pageControls.filterYtd')
  }
  if (from && to) return t('viewBar.range', { from: text(from), to: text(to) })
  if (from) return t('viewBar.since', { date: text(from) })
  if (to) return t('viewBar.until', { date: text(to) })
  return t('viewBar.all')
}
