import { Box, Button, Dialog, Flex, Portal, Stack, Text } from '@chakra-ui/react'
import type { CellValueChangedEvent, ColDef, ICellRendererParams } from 'ag-grid-community'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { LuMaximize2, LuMinimize2, LuRotateCcw, LuUnlink } from 'react-icons/lu'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useFormat } from '../../i18n/useFormat'
import type { ActivityMergeDialogQuery } from './__generated__/ActivityMergeDialogQuery.graphql'
import type { ActivityRow } from './ActivitiesGridTypes'
import { useActivityMergeMutations } from './useActivityMergeMutations'

const dialogQuery = graphql`
  query ActivityMergeDialogQuery($id: ID!) {
    node(id: $id) {
      ... on Activity {
        id
        mergedActivities {
          id
          date
          type
          description
          time
          distance
          averageSpeed
          elevationGain
          tss
          heartRateMin
          heartRateMax
          heartRateAverage
          mood
          effort
          wind
          source
          vehicle {
            id
            brand
            model
            nickname
          }
          gadgets {
            id
            brand
            model
            nickname
          }
          tags {
            id
            name
          }
        }
      }
    }
  }
`

type ActivityMergeDialogProps = {
  /** The merged activity to show; the dialog is closed while this is null. */
  mergedId: string | null
  /** The activities ticked in the table, which can be added to the merge. */
  selectedRows: readonly ActivityRow[]
  /** The Activities table's columns, so the originals are shown and edited the same way. */
  columnDefs: readonly ColDef<ActivityRow>[]
  onCellValueChanged: (event: CellValueChangedEvent<ActivityRow>) => void
  onClose: () => void
  /** The merge changed on the server, so the table reloads its rows. */
  onChanged: () => void
}

const hiddenColumns = new Set(['merge', 'actions'])
const alwaysShownColumns = new Set(['description', 'vehicle'])

/** A table of the original activities of a merged activity, with adding, removing, resetting and splitting. */
export function ActivityMergeDialog(props: ActivityMergeDialogProps) {
  if (!props.mergedId) return null
  return (
    <Suspense fallback={null}>
      <ActivityMergeDialogContent key={props.mergedId} {...props} mergedId={props.mergedId} />
    </Suspense>
  )
}

function ActivityMergeDialogContent({
  mergedId,
  selectedRows,
  columnDefs,
  onCellValueChanged,
  onClose,
  onChanged,
}: ActivityMergeDialogProps & { mergedId: string }) {
  const { t } = useTranslation()
  const format = useFormat()
  const [fetchKey, setFetchKey] = useState(0)
  const data = useLazyLoadQuery<ActivityMergeDialogQuery>(
    dialogQuery,
    { id: mergedId },
    { fetchKey, fetchPolicy: 'network-only' },
  )
  const [fullscreen, setFullscreen] = useState(false)
  const [confirming, setConfirming] = useState<'split' | 'reset' | null>(null)
  const mutations = useActivityMergeMutations()
  const originals: readonly ActivityRow[] = data.node?.mergedActivities ?? []
  const missing = originals.length === 0

  useEffect(() => {
    if (missing) onClose()
  }, [missing, onClose])

  const refresh = () => {
    setFetchKey((key) => key + 1)
    onChanged()
  }

  const finish = () => {
    onChanged()
    onClose()
  }

  const removeOriginal = (original: ActivityRow) =>
    mutations.remove(mergedId, original.id, { onSuccess: (kept) => (kept ? refresh() : finish()) })

  const originalColumns = useMemo<ColDef<ActivityRow>[]>(
    () => [
      ...columnDefs
        .filter(({ colId }) => !colId || !hiddenColumns.has(colId))
        .map((column) => ({
          ...column,
          initialHide: alwaysShownColumns.has(column.colId ?? '') ? false : column.initialHide,
          filter: false,
          sortable: false,
          suppressHeaderMenuButton: true,
        })),
      {
        colId: 'removeOriginal',
        headerName: t('activities.merge.detail.removeColumn'),
        width: 120,
        pinned: 'right',
        sortable: false,
        filter: false,
        suppressHeaderMenuButton: true,
        cellRenderer: ({ data: row }: ICellRendererParams<ActivityRow>) =>
          row ? (
            <Button
              size="xs"
              variant="ghost"
              colorPalette="red"
              disabled={mutations.isSaving}
              aria-label={t('activities.merge.detail.removeMember', {
                date: format.dateTime(row.date),
              })}
              onClick={() => removeOriginal(row)}
            >
              {t('activities.merge.detail.remove')}
            </Button>
          ) : null,
      },
    ],
    // removeOriginal only closes over stable mutation callbacks and the merge id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columnDefs, format, mutations.isSaving, mergedId, t],
  )

  if (missing) return null

  const originalIds = new Set(originals.map((original) => original.id))
  const addable = selectedRows.filter((row) => row.id !== mergedId && !originalIds.has(row.id))

  return (
    <>
      <Dialog.Root
        open
        onOpenChange={(details) => {
          if (!mutations.isSaving && !details.open) onClose()
        }}
        placement={{ base: 'bottom', sm: 'center' }}
        motionPreset="slide-in-bottom"
        scrollBehavior="inside"
        size={fullscreen ? 'full' : 'cover'}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content colorPalette="brand">
              <Dialog.Header
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                gap="3"
              >
                <Dialog.Title>{t('activities.merge.detail.title')}</Dialog.Title>
                <Button
                  size="xs"
                  variant="ghost"
                  aria-pressed={fullscreen}
                  aria-label={t(
                    fullscreen
                      ? 'activities.merge.detail.exitFullscreen'
                      : 'activities.merge.detail.fullscreen',
                  )}
                  onClick={() => setFullscreen((value) => !value)}
                >
                  {fullscreen ? <LuMinimize2 aria-hidden /> : <LuMaximize2 aria-hidden />}
                </Button>
              </Dialog.Header>
              <Dialog.Body>
                <Stack gap="4">
                  <Text>{t('activities.merge.detail.description')}</Text>
                  <AgGridTable<ActivityRow>
                    ariaLabel={t('activities.merge.detail.members')}
                    height={fullscreen ? 'calc(100dvh - 18rem)' : 'min(24rem, 50dvh)'}
                    busy={mutations.isSaving}
                    rowData={[...originals]}
                    columnDefs={originalColumns}
                    getRowId={({ data: row }) => row.id}
                    defaultColDef={{ resizable: true, minWidth: 100 }}
                    onCellValueChanged={onCellValueChanged}
                  />
                  <Flex gap="2" wrap="wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={addable.length === 0 || mutations.isSaving}
                      onClick={() =>
                        mutations.add(
                          mergedId,
                          addable.map(({ id }) => id),
                          { onSuccess: refresh },
                        )
                      }
                    >
                      {t('activities.merge.detail.addSelected', { count: addable.length })}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={mutations.isSaving}
                      onClick={() => setConfirming('reset')}
                    >
                      <LuRotateCcw aria-hidden />
                      {t('activities.merge.reset.action')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      colorPalette="red"
                      disabled={mutations.isSaving}
                      onClick={() => setConfirming('split')}
                    >
                      <LuUnlink aria-hidden />
                      {t('activities.merge.split.action')}
                    </Button>
                  </Flex>
                </Stack>
              </Dialog.Body>
              <Dialog.Footer>
                <Box flex="1" />
                <Dialog.ActionTrigger asChild>
                  <Button variant="outline" disabled={mutations.isSaving}>
                    {t('activities.merge.detail.close')}
                  </Button>
                </Dialog.ActionTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
      <ConfirmDialog
        open={confirming === 'split'}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={t('activities.merge.split.title')}
        description={t('activities.merge.split.description')}
        confirmLabel={t('activities.merge.split.confirm')}
        busy={mutations.isSaving}
        onConfirm={() => mutations.split(mergedId, { onSuccess: finish })}
      />
      <ConfirmDialog
        open={confirming === 'reset'}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={t('activities.merge.reset.title')}
        description={t('activities.merge.reset.description')}
        confirmLabel={t('activities.merge.reset.confirm')}
        busy={mutations.isSaving}
        onConfirm={() =>
          mutations.reset(mergedId, {
            onSuccess: () => {
              setConfirming(null)
              onChanged()
            },
          })
        }
      />
    </>
  )
}
