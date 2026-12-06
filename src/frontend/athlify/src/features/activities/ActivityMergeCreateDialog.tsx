import { Box, Grid, Stack, Table, Text } from '@chakra-ui/react'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { FormDialog } from '../../components/FormDialog'
import { useFormat } from '../../i18n/useFormat'
import type { ActivityMergeCreateDialogQuery } from './__generated__/ActivityMergeCreateDialogQuery.graphql'
import type { ActivityRow } from './ActivitiesGridTypes'
import { enumLabel, formatDuration, formatOptionalNumber } from './activityFormatting'
import { mergeMismatches, previewMerge, type MergeSource } from './activityMerge'

const originalsQuery = graphql`
  query ActivityMergeCreateDialogQuery($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Activity {
        id
        mergedActivities {
          id
          date
          type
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
  const mergedIds = props.activities.filter((row) => row.source === 'MERGED').map(({ id }) => id)
  if (mergedIds.length === 0) {
    return <MergePreview {...props} originals={props.activities} flat={false} />
  }
  return (
    <Suspense fallback={null}>
      <MergePreviewWithOriginals {...props} mergedIds={mergedIds} />
    </Suspense>
  )
}

function MergePreviewWithOriginals({
  mergedIds,
  ...props
}: MergeCreateDialogProps & { mergedIds: string[] }) {
  const data = useLazyLoadQuery<ActivityMergeCreateDialogQuery>(
    originalsQuery,
    { ids: mergedIds },
    { fetchPolicy: 'network-only' },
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

  const duration = (seconds: number) =>
    `${formatDuration(seconds)} ${t('activities.units.duration')}`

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
          borderColor="border.emphasized"
          borderRadius="md"
          p="3"
          role="group"
          aria-label={t('activities.merge.create.preview')}
        >
          <Text fontWeight="medium">
            {merged.name || merged.description || enumLabel(t, 'types', merged.type)}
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
                    {row.name || row.description || enumLabel(t, 'types', row.type)}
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
