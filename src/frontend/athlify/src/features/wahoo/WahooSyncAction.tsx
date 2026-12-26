import { Box, Flex, IconButton, Link } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlug, LuRefreshCw, LuTriangleAlert } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { Link as RouterLink } from 'react-router-dom'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFormat } from '../../i18n/useFormat'
import { paths } from '../../navigation/paths'
import { useFetchKey } from '../../relay/useFetchKey'
import { WahooSyncDialog } from './WahooSyncDialog'
import { wahooErrorKeyForCode } from './wahooErrors'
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
  const failure = wahooStatus?.lastSyncError
    ? t(wahooErrorKeyForCode(wahooStatus.lastSyncError))
    : undefined
  const lastSync = wahooStatus?.lastSyncAt
    ? t('wahoo.sync.last', { date: format.dateTime(wahooStatus.lastSyncAt) })
    : undefined

  if (!wahooStatus?.configured) return null

  if (!wahooStatus.connected && !open) {
    const label = t('wahoo.sync.connect')
    return (
      <IconButton size="sm" variant="outline" asChild>
        <RouterLink to={paths.settings} aria-label={label} title={label}>
          <LuPlug aria-hidden />
        </RouterLink>
      </IconButton>
    )
  }

  return (
    <Flex align="center" gap="2" wrap="wrap">
      <WahooSyncStatus
        compact
        lastSyncAt={wahooStatus.lastSyncAt}
        lastSyncError={wahooStatus.lastSyncError}
      />
      {failure && (
        <Link
          asChild
          hideBelow="xl"
          textStyle="sm"
          color="fg.error"
          justifyContent="center"
          h="9"
          minW="9"
        >
          <RouterLink to={paths.settings} aria-label={t('wahoo.sync.details')} title={failure}>
            <LuTriangleAlert aria-hidden />
          </RouterLink>
        </Link>
      )}
      <IconButton
        size="sm"
        variant="outline"
        position="relative"
        aria-label={t('wahoo.sync.action')}
        title={failure ?? lastSync ?? t('wahoo.sync.action')}
        onClick={() => setOpen(true)}
      >
        <LuRefreshCw aria-hidden />
        {failure && (
          <Box hideFrom="xl" position="absolute" top="0.5" right="0.5" color="fg.error">
            <LuTriangleAlert aria-hidden size="0.7rem" />
          </Box>
        )}
      </IconButton>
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
