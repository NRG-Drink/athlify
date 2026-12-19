import { Box, Button, Flex, Link } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlug, LuRefreshCw } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { Link as RouterLink } from 'react-router-dom'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFormat } from '../../i18n/useFormat'
import { paths } from '../../navigation/paths'
import { useFetchKey } from '../../relay/useFetchKey'
import { WahooSyncDialog } from './WahooSyncDialog'
import { WahooSyncStatus } from './WahooSyncStatus'
import type { WahooSyncActionQuery } from './__generated__/WahooSyncActionQuery.graphql'

const query = graphql`
  query WahooSyncActionQuery {
    wahooStatus {
      configured
      connected
      lastSyncAt
      lastSyncError
    }
  }
`

interface ContentProps {
  fetchKey: number
  refresh: () => void
  onImported: () => void
}

function Content({ fetchKey, refresh, onImported }: ContentProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const { wahooStatus } = useLazyLoadQuery<WahooSyncActionQuery>(
    query,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  const [open, setOpen] = useState(false)

  if (!wahooStatus?.configured) return null

  if (!wahooStatus.connected && !open) {
    const label = t('wahoo.sync.connect')
    return (
      <Button size="sm" variant="outline" px={{ base: '0', xl: '3.5' }} asChild>
        <RouterLink to={paths.settings} aria-label={label} title={label}>
          <LuPlug aria-hidden />
          <Box as="span" hideBelow="xl">
            {label}
          </Box>
        </RouterLink>
      </Button>
    )
  }

  return (
    <Flex align="center" gap="2" wrap="wrap">
      <WahooSyncStatus
        compact
        lastSyncAt={wahooStatus.lastSyncAt}
        lastSyncError={wahooStatus.lastSyncError}
      />
      {wahooStatus.lastSyncError && (
        <Link asChild textStyle="sm">
          <RouterLink to={paths.settings}>{t('wahoo.sync.details')}</RouterLink>
        </Link>
      )}
      <Button
        size="sm"
        variant="outline"
        px={{ base: '0', xl: '3.5' }}
        aria-label={t('wahoo.sync.action')}
        title={
          wahooStatus.lastSyncAt
            ? t('wahoo.sync.last', { date: format.dateTime(wahooStatus.lastSyncAt) })
            : t('wahoo.sync.action')
        }
        onClick={() => setOpen(true)}
      >
        <LuRefreshCw aria-hidden />
        <Box as="span" hideBelow="xl">
          {t('wahoo.sync.action')}
        </Box>
      </Button>
      {open && (
        <WahooSyncDialog
          onClose={(imported) => {
            setOpen(false)
            refresh()
            if (imported) onImported()
          }}
        />
      )}
    </Flex>
  )
}

/**
 * The synchronization button with its status. It loads on its own and shows nothing while loading or
 * when the status cannot be read, so it never holds up the page around it.
 */
export function WahooSyncAction({ onImported }: { onImported: () => void }) {
  const [fetchKey, refresh] = useFetchKey()

  return (
    <QueryBoundary onRetry={refresh} fallback={null} errorFallback={null}>
      <Content fetchKey={fetchKey} refresh={refresh} onImported={onImported} />
    </QueryBoundary>
  )
}
