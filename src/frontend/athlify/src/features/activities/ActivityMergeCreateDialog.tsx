import { Box, List, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FormDialog } from '../../components/FormDialog'
import { useFormat } from '../../i18n/useFormat'
import { enumLabel, formatDuration, formatOptionalNumber } from './activityFormatting'
import type { ActivityRow } from './ActivitiesGridTypes'
import { mergeMismatches } from './activityMerge'

type MergeCreateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The activities to merge, at least two. */
  activities: readonly ActivityRow[]
  busy: boolean
  onSubmit: () => void
}

const sumOf = (values: readonly (number | null | undefined)[]) =>
  values.reduce<number>((sum, value) => sum + (value ?? 0), 0)

/** Shows the totals the merge will have and warns when the activities differ. */
export function ActivityMergeCreateDialog({
  open,
  onOpenChange,
  activities,
  busy,
  onSubmit,
}: MergeCreateDialogProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const mismatches = mergeMismatches(activities)
  const hasMismatch = mismatches.day || mismatches.type || mismatches.vehicle
  const hasMerged = activities.some((row) => row.source === 'MERGED')

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('activities.merge.create.title')}
      submitLabel={t('activities.merge.create.submit')}
      busy={busy}
      onSubmit={onSubmit}
    >
      <Stack gap="4">
        <Text>{t('activities.merge.create.description', { count: activities.length })}</Text>
        <Box role="group" aria-label={t('activities.merge.detail.members')}>
          <List.Root unstyled gap="1">
            {activities.map((row) => (
              <List.Item key={row.id}>
                {format.dateTime(row.date)} · {row.description || enumLabel(t, 'types', row.type)} ·{' '}
                {formatDuration(row.time)} {t('activities.units.duration')} ·{' '}
                {formatOptionalNumber(format, row.distance, 1)} {t('activities.units.distance')}
              </List.Item>
            ))}
          </List.Root>
        </Box>
        {hasMerged ? (
          <Text role="note">{t('activities.merge.create.flat')}</Text>
        ) : (
          <Stack gap="1" aria-label={t('activities.merge.create.totals')} role="group">
            <Text fontWeight="medium">{t('activities.merge.create.totals')}</Text>
            <List.Root unstyled>
              <List.Item>
                {t('activities.columns.duration')}:{' '}
                {formatDuration(sumOf(activities.map((row) => row.time)))}
              </List.Item>
              <List.Item>
                {t('activities.columns.distance')}:{' '}
                {formatOptionalNumber(format, sumOf(activities.map((row) => row.distance)), 1)}{' '}
                {t('activities.units.distance')}
              </List.Item>
              <List.Item>
                {t('activities.columns.elevationGain')}:{' '}
                {formatOptionalNumber(format, sumOf(activities.map((row) => row.elevationGain)), 0)}{' '}
                {t('activities.units.elevation')}
              </List.Item>
            </List.Root>
          </Stack>
        )}
        {hasMismatch && (
          <Text role="status" color="fg.warning">
            {t('activities.merge.create.mismatch', {
              reasons: (['day', 'type', 'vehicle'] as const)
                .filter((key) => mismatches[key])
                .map((key) => t(`activities.merge.mismatch.${key}`))
                .join(', '),
            })}
          </Text>
        )}
      </Stack>
    </FormDialog>
  )
}
