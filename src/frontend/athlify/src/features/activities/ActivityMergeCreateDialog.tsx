import { Box, Grid, Stack, Table, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { FormDialog } from '../../components/FormDialog'
import { LoadingIndicator } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFormat } from '../../i18n/useFormat'
import { useFetchKey } from '../../relay/useFetchKey'
import type { ActivityMergeCreateDialogQuery } from './__generated__/ActivityMergeCreateDialogQuery.graphql'
import type { ActivityRow } from './ActivitiesGridTypes'
import { formatDuration, formatOptionalNumber } from './activityFormatting'
import { mergeMismatches, previewMerge, type MergeSource } from './activityMerge'

const originalsQuery = graphql`
  query ActivityMergeCreateDialogQuery($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Activity {
        id
        mergedActivities {
          id
          date
          type {
            id
            name
            color
          }
          name
          description
          time
          elapsedTime
          distance
          elevationGain
          tss
          heartRateMin
          heartRateMax
          heartRateAverage
          bike {
            id
            brand
            model
            nickname
          }
        }
      }
    }
  }
`

type MergeCreateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The ticked activities, at least two. */
  activities: readonly ActivityRow[]
  busy: boolean
  onSubmit: () => void
}

/** Shows the merged activity as it will be created and saves nothing until the user confirms. */
export function ActivityMergeCreateDialog(props: MergeCreateDialogProps) {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  const mergedIds = props.activities.filter((row) => row.source === 'MERGED').map(({ id }) => id)
  if (mergedIds.length === 0) {
    return <MergePreview {...props} originals={props.activities} flat={false} />
  }
  const frame = (state: ReactNode) => (
    <FormDialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={t('activities.merge.create.title')}
      submitLabel={t('activities.merge.create.submit')}
      busy={false}
      submitDisabled
      onSubmit={props.onSubmit}
      size="xl"
    >
      {state}
    </FormDialog>
  )
  return (
    <QueryBoundary
      onRetry={retry}
      fallback={frame(<LoadingIndicator />)}
      errorFrame={frame}
      errorMessage={t('activities.merge.errors.loadFailed')}
    >
      <MergePreviewWithOriginals {...props} mergedIds={mergedIds} fetchKey={fetchKey} />
    </QueryBoundary>
  )
}

function MergePreviewWithOriginals({
  mergedIds,
  fetchKey,
  ...props
}: MergeCreateDialogProps & { mergedIds: string[]; fetchKey: number }) {
  const data = useLazyLoadQuery<ActivityMergeCreateDialogQuery>(
    originalsQuery,
    { ids: mergedIds },
    { fetchKey, fetchPolicy: 'network-only' },
  )
  const flattened = data.nodes.flatMap((node) => node?.mergedActivities ?? [])
  const plain = props.activities.filter((row) => row.source !== 'MERGED')
  return <MergePreview {...props} originals={[...plain, ...flattened]} flat />
}

function MergePreview({
  open,
  onOpenChange,
  busy,
  onSubmit,
  originals,
  flat,
}: MergeCreateDialogProps & { originals: readonly MergeSource[]; flat: boolean }) {
  const { t } = useTranslation()
  const format = useFormat()
  const merged = previewMerge(originals)
  const mismatches = mergeMismatches(originals)
  const hasMismatch = mismatches.day || mismatches.type || mismatches.bike

  const duration = formatDuration

  const summary = [
    [t('activities.columns.date'), format.dateTime(merged.date)],
    [t('activities.columns.duration'), duration(merged.time)],
    [t('activities.columns.elapsedTime'), duration(merged.elapsedTime)],
    [
      t('activities.columns.distance'),
      `${formatOptionalNumber(format, merged.distance, 1)} ${t('activities.units.distance')}`,
    ],
    [
      t('activities.columns.elevationGain'),
      merged.elevationGain === null
        ? '—'
        : `${formatOptionalNumber(format, merged.elevationGain, 0)} ${t('activities.units.elevation')}`,
    ],
    [
      t('activities.columns.heartRate'),
      merged.heartRateAverage === null ? '—' : String(merged.heartRateAverage),
    ],
  ] as const

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('activities.merge.create.title')}
      submitLabel={t('activities.merge.create.submit')}
      busy={busy}
      onSubmit={onSubmit}
      size="xl"
    >
      <Stack gap="4">
        <Box
          borderWidth="1px"
          borderColor="border"
          borderRadius="l2"
          p="3"
          role="group"
          aria-label={t('activities.merge.create.preview')}
        >
          <Text fontWeight="medium">
            {merged.name || merged.description || merged.type?.name || t('activities.untyped')}
          </Text>
          <Text textStyle="xs" color="fg.muted" mb="3">
            {t('activities.merge.create.takes', { count: originals.length })}
          </Text>
          <Grid templateColumns="repeat(auto-fit, minmax(8rem, 1fr))" gap="3">
            {summary.map(([label, value]) => (
              <Box key={label}>
                <Text textStyle="xs" color="fg.muted">
                  {label}
                </Text>
                <Text fontWeight="medium">{value}</Text>
              </Box>
            ))}
          </Grid>
        </Box>
        {flat && <Text role="note">{t('activities.merge.create.flat')}</Text>}
        {hasMismatch && (
          <Text role="status" color="fg.warning">
            {t('activities.merge.create.mismatch', {
              reasons: (['day', 'type', 'bike'] as const)
                .filter((key) => mismatches[key])
                .map((key) => t(`activities.merge.mismatch.${key}`))
                .join(', '),
            })}
          </Text>
        )}
        <Box
          maxH="14rem"
          overflowY="auto"
          role="group"
          aria-label={t('activities.merge.detail.members')}
        >
          <Table.Root size="sm" stickyHeader>
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t('activities.columns.date')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('activities.columns.name')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">
                  {t('activities.columns.duration')}
                </Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">
                  {t('activities.columns.distance')}
                </Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {originals.map((row) => (
                <Table.Row key={row.id}>
                  <Table.Cell>{format.dateTime(row.date)}</Table.Cell>
                  <Table.Cell>
                    {row.name || row.description || row.type?.name || t('activities.untyped')}
                  </Table.Cell>
                  <Table.Cell textAlign="end">{formatDuration(row.time)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    {formatOptionalNumber(format, row.distance, 1)}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Box>
      </Stack>
    </FormDialog>
  )
}
