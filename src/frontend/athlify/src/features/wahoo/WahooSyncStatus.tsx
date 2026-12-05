import { Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuTriangleAlert } from 'react-icons/lu'
import { useFormat } from '../../i18n/useFormat'
import { wahooErrorKeyForCode } from './wahooErrors'

interface WahooSyncStatusProps {
  lastSyncAt: string | null | undefined
  lastSyncError: string | null | undefined
}

/** When the latest synchronization ran, or why it failed. */
export function WahooSyncStatus({ lastSyncAt, lastSyncError }: WahooSyncStatusProps) {
  const { t } = useTranslation()
  const format = useFormat()

  if (lastSyncError) {
    return (
      <Flex align="center" gap="1" textStyle="sm" color="fg.error">
        <LuTriangleAlert aria-hidden />
        <Text>{t(wahooErrorKeyForCode(lastSyncError))}</Text>
      </Flex>
    )
  }

  return (
    <Text textStyle="sm" color="fg.muted">
      {lastSyncAt
        ? t('wahoo.sync.last', { date: format.dateTime(lastSyncAt) })
        : t('wahoo.sync.never')}
    </Text>
  )
}
