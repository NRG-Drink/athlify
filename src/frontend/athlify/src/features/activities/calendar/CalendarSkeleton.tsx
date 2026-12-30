import { Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { CALENDAR_HEIGHT } from './calendarHeight'

export function CalendarSkeleton() {
  const { t } = useTranslation()
  return (
    <Stack gap="3" role="status" aria-busy="true" aria-label={t('page.loading')}>
      <Skeleton h={{ base: '18', md: '14.5' }} borderRadius="l3" />
      <Skeleton h={CALENDAR_HEIGHT} minH="28rem" />
    </Stack>
  )
}
