import { Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuTriangleAlert } from 'react-icons/lu'
import { useFormat } from '../../i18n/useFormat'
import { wahooErrorKeyForCode } from './wahooErrors'

interface WahooSyncStatusProps {
  lastSyncAt: string | null | undefined
  lastSyncError: string | null | undefined
  /** Keeps the text for screen readers only, where there is no room to show it. */
  compact?: boolean
}

/** When the latest synchronization ran, or why it failed. */
export function WahooSyncStatus({
  lastSyncAt,
  lastSyncError,
  compact = false,
}: WahooSyncStatusProps) {
  const { t } = useTranslation()
  const format = useFormat()

  if (lastSyncError) {
    return (
      <Flex align="center" gap="1" textStyle="sm" color="fg.error">
        <LuTriangleAlert aria-hidden />
        <Text srOnly={compact}>{t(wahooErrorKeyForCode(lastSyncError))}</Text>
      </Flex>
    )
  }

  return (
    <Text textStyle="sm" color="fg.muted" srOnly={compact}>
      {lastSyncAt
        ? t('wahoo.sync.last', { date: format.dateTime(lastSyncAt) })
        : t('wahoo.sync.never')}
    </Text>
  )
}
