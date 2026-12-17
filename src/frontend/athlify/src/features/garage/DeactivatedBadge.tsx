import { Badge } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuArchive } from 'react-icons/lu'
import { useFormat } from '../../i18n/useFormat'
import { isDeactivated } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'

export function DeactivatedBadge({ date }: { date: string | null | undefined }) {
  const { t } = useTranslation()
  const format = useFormat()
  if (!date || !isDeactivated({ deactivationDate: date }, localDateKey(new Date()))) return null

  return (
    <Badge variant="subtle" bg="bg.muted" color="fg.muted" alignSelf="flex-start">
      <LuArchive aria-hidden />
      {t('garage.deactivatedOn', { date: format.date(date) })}
    </Badge>
  )
}
