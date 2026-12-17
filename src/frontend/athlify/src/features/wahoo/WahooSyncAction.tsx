import { Box, Button, Flex, Link } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuRefreshCw } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { Link as RouterLink } from 'react-router-dom'
import { QueryBoundary } from '../../components/QueryBoundary'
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
  const { wahooStatus } = useLazyLoadQuery<WahooSyncActionQuery>(
    query,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  const [open, setOpen] = useState(false)

  if (!wahooStatus?.configured) return null

  if (!wahooStatus.connected && !open) {
    return (
      <Button size="sm" variant="outline" asChild>
        <RouterLink to={paths.settings}>{t('wahoo.sync.connect')}</RouterLink>
      </Button>
    )
  }

  return (
    <Flex align="center" gap="2" wrap="wrap">
      <WahooSyncStatus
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
        aria-label={t('wahoo.sync.action')}
        onClick={() => setOpen(true)}
      >
        <LuRefreshCw aria-hidden />
        <Box as="span" hideBelow="sm">
          {t('wahoo.sync.action')}
        </Box>
        <Box as="span" hideFrom="sm">
          {t('wahoo.sync.shortAction')}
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
