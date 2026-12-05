import { Link, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { useFormat } from '../../i18n/useFormat'
import { paths } from '../../navigation/paths'
import { formatDuration } from '../activities/activityFormatting'
import type { WahooImportResult } from './useWahooSync'

/** The count and distance of rides, large. */
export function WahooRideTotal({ count, distance }: { count: number; distance: number }) {
  const { t } = useTranslation()
  const format = useFormat()
  return (
    <Text textStyle="kpi">
      {t('wahoo.sync.total', { count, distance: format.measure(distance, 'km', 0) })}
    </Text>
  )
}

/** What an import did. */
export function WahooSyncSummary({ result }: { result: WahooImportResult }) {
  const { t } = useTranslation()
  const format = useFormat()
  const { pathname } = useLocation()
  const ride = result.singleRide
  const notes = [
    ['wahoo.sync.linked', result.linkedCount],
    ['wahoo.sync.waiting', result.waitingCount],
    ['wahoo.sync.skipped', result.skippedCount],
    ['wahoo.sync.stale', result.staleCount],
  ] as const

  const visibleNotes = notes.filter(([, count]) => count > 0)

  return (
    <Stack gap="3">
      {result.importedCount === 0 && visibleNotes.length === 0 && (
        <Text>{t('wahoo.sync.applied')}</Text>
      )}
      {result.importedCount > 0 && (
        <WahooRideTotal count={result.importedCount} distance={result.importedDistance} />
      )}
      {ride && (
        <Text>
          {[
            format.date(ride.date),
            ride.description,
            format.measure(ride.distance, 'km', 1),
            formatDuration(ride.time),
            format.measure(ride.elevationGain ?? undefined, 'm', 0),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      )}
      {visibleNotes.map(([key, count]) => (
        <Text key={key}>{t(key, { count })}</Text>
      ))}
      {result.importedCount > 0 && (
        <Text textStyle="sm" color="fg.muted">
          {t('wahoo.sync.assignBicycle')}
        </Text>
      )}
      {pathname !== paths.activities && (
        <Link asChild>
          <RouterLink to={paths.activities}>{t('wahoo.sync.toActivities')}</RouterLink>
        </Link>
      )}
    </Stack>
  )
}
