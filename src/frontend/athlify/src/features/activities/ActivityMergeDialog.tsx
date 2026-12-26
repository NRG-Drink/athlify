import { Box, Button, Dialog, Flex, Portal, Stack, Text } from '@chakra-ui/react'
import type { CellValueChangedEvent, ColDef, GridApi, ICellRendererParams } from 'ag-grid-community'
import {
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { useTranslation } from 'react-i18next'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { LuMaximize2, LuMinimize2, LuRotateCcw, LuUnlink, LuX } from 'react-icons/lu'
import { useFittedGridHeight } from '../../components/ag-grid/useFittedGridHeight'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { LoadingIndicator } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFormat } from '../../i18n/useFormat'
import { useFetchKey } from '../../relay/useFetchKey'
import type { ActivityMergeDialogQuery } from './__generated__/ActivityMergeDialogQuery.graphql'
import type { ActivityRow } from './ActivitiesGridTypes'
import { useActivityMergeMutations } from './useActivityMergeMutations'

const dialogQuery = graphql`
  query ActivityMergeDialogQuery($id: ID!) {
    node(id: $id) {
      __typename
      ... on Activity {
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
        wahooWorkoutId
        bike {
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
          color
        }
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
          wahooWorkoutId
          bike {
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
            color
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
  /** Called with the activities that are no longer rows of their own. */
  onRowsGone: (ids: readonly string[]) => void
}

const hiddenColumns = new Set(['merge', 'actions', 'name'])
const alwaysShownColumns = new Set(['description', 'bike'])
/** Column defaults of the originals table. */
const originalColDef = { resizable: true, minWidth: 100 }

/** A table of the original activities of a merged activity, with adding, removing, resetting and splitting. */
export function ActivityMergeDialog(props: ActivityMergeDialogProps) {
  if (!props.mergedId) return null
  return <ActivityMergeDialogFrame key={props.mergedId} {...props} mergedId={props.mergedId} />
}

/** The dialog itself, which stays open while the originals load or could not be loaded. */
function ActivityMergeDialogFrame(props: ActivityMergeDialogProps & { mergedId: string }) {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  const [fullscreen, setFullscreen] = useState(false)
  const gridApiRef = useRef<GridApi<ActivityRow> | null>(null)
  const [content, setContent] = useState<HTMLDivElement | null>(null)
  const mutations = useActivityMergeMutations()
  const withoutOriginals = (state: ReactNode) => (
    <>
      <Dialog.Header>
        <Dialog.Title>{t('activities.merge.detail.title')}</Dialog.Title>
      </Dialog.Header>
      <Dialog.Body pb="6">{state}</Dialog.Body>
      <Dialog.CloseTrigger asChild>
        <Button size="xs" variant="ghost" aria-label={t('activities.merge.detail.close')}>
          <LuX aria-hidden />
        </Button>
      </Dialog.CloseTrigger>
    </>
  )

  return (
    <Dialog.Root
      open
      onEscapeKeyDown={(event) => {
        const api = gridApiRef.current
        const cell = api?.getEditingCells()[0]
        if (!api || !cell?.column) return
        event.preventDefault()
        api.stopEditing(true)
        api.setFocusedCell(cell.rowIndex, cell.column, cell.rowPinned)
      }}
      onOpenChange={(details) => {
        if (!mutations.isSaving && !details.open) props.onClose()
      }}
      placement={{ base: 'bottom', sm: 'center' }}
      motionPreset="slide-in-bottom"
      scrollBehavior="inside"
      size={fullscreen ? 'full' : { mdDown: 'full', md: 'cover' }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content
            ref={setContent}
            colorPalette="brand"
            height="auto"
            maxH={fullscreen ? '100dvh' : { base: '100dvh', md: 'calc(100dvh - 5rem)' }}
          >
            <QueryBoundary
              onRetry={retry}
              fallback={withoutOriginals(<LoadingIndicator />)}
              errorFrame={withoutOriginals}
              errorMessage={t('activities.merge.errors.loadFailed')}
            >
              <ActivityMergeDialogContent
                {...props}
                loadKey={fetchKey}
                fullscreen={fullscreen}
                onToggleFullscreen={() => setFullscreen((value) => !value)}
                gridApiRef={gridApiRef}
                dialogElement={content}
                mutations={mutations}
              />
            </QueryBoundary>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}

type ActivityMergeDialogContentProps = ActivityMergeDialogProps & {
  mergedId: string
  loadKey: number
  fullscreen: boolean
  onToggleFullscreen: () => void
  gridApiRef: RefObject<GridApi<ActivityRow> | null>
  dialogElement: HTMLDivElement | null
  mutations: ReturnType<typeof useActivityMergeMutations>
}

function ActivityMergeDialogContent({
  mergedId,
  selectedRows,
  columnDefs,
  onCellValueChanged,
  onClose,
  onChanged,
  onRowsGone,
  loadKey,
  fullscreen,
  onToggleFullscreen,
  gridApiRef,
  dialogElement,
  mutations,
}: ActivityMergeDialogContentProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const [changeCount, setChangeCount] = useState(0)
  const data = useLazyLoadQuery<ActivityMergeDialogQuery>(
    dialogQuery,
    { id: mergedId },
    { fetchKey: `${loadKey}:${changeCount}`, fetchPolicy: 'network-only' },
  )
  const merged = data.node?.__typename === 'Activity' ? data.node : null
  const { containerRef, gridRef, fixedHeight } = useFittedGridHeight(
    `${merged?.mergedActivities.length ?? 0}:${fullscreen}`,
  )
  const [confirming, setConfirming] = useState<'split' | 'reset' | null>(null)
  const parentRows = useMemo<ActivityRow[] | undefined>(
    () => (merged ? [{ ...merged }] : undefined),
    [merged],
  )
  const originals = useMemo<ActivityRow[]>(
    () => merged?.mergedActivities.map((original) => ({ ...original })) ?? [],
    [merged],
  )
  const missing = originals.length === 0

  useEffect(() => {
    if (missing) onClose()
  }, [missing, onClose])

  const focusDialogIfFocusLeft = () => {
    if (document.activeElement === document.body) dialogElement?.focus()
  }
  useEffect(focusDialogIfFocusLeft, [dialogElement])

  const refresh = () => {
    startTransition(() => setChangeCount((count) => count + 1))
    onChanged()
  }

  const finish = () => {
    onRowsGone([mergedId])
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
        width: 150,
        pinned: 'right',
        sortable: false,
        filter: false,
        suppressHeaderMenuButton: true,
        cellRenderer: ({ data: row, node }: ICellRendererParams<ActivityRow>) =>
          row && node.rowPinned ? (
            <Text fontWeight="medium">{t('activities.merge.detail.parent')}</Text>
          ) : row ? (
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
      <Dialog.Header
        display="grid"
        gridTemplateColumns={{ base: 'minmax(0, 1fr) auto', md: '1fr auto 1fr' }}
        gridTemplateAreas={{
          base: '"title window" "actions actions"',
          md: '"title actions window"',
        }}
        alignItems="center"
        gap="3"
      >
        <Dialog.Title gridArea="title">{t('activities.merge.detail.title')}</Dialog.Title>
        <Flex
          gridArea="actions"
          gap="2"
          wrap="wrap"
          justifyContent={{ base: 'flex-start', md: 'center' }}
        >
          <Button
            size="sm"
            variant="outline"
            disabled={addable.length === 0 || mutations.isSaving}
            onClick={() =>
              mutations.add(
                mergedId,
                addable.map(({ id }) => id),
                {
                  onSuccess: () => {
                    onRowsGone(addable.map((row) => row.id))
                    refresh()
                  },
                },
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
        <Flex gridArea="window" gap="1" justifyContent="flex-end">
          <Button
            size="xs"
            variant="ghost"
            hideBelow="md"
            aria-pressed={fullscreen}
            aria-label={t(
              fullscreen
                ? 'activities.merge.detail.exitFullscreen'
                : 'activities.merge.detail.fullscreen',
            )}
            onClick={onToggleFullscreen}
          >
            {fullscreen ? <LuMinimize2 aria-hidden /> : <LuMaximize2 aria-hidden />}
          </Button>
          <Dialog.ActionTrigger asChild>
            <Button
              size="xs"
              variant="ghost"
              disabled={mutations.isSaving}
              aria-label={t('activities.merge.detail.close')}
            >
              <LuX aria-hidden />
            </Button>
          </Dialog.ActionTrigger>
        </Flex>
      </Dialog.Header>
      <Dialog.Body ref={containerRef} overflow={{ base: 'auto', md: 'hidden' }} minH="0">
        <Stack gap="3">
          <Text textStyle="sm" color="fg.muted">
            {t('activities.merge.detail.description')}
          </Text>
          <Box ref={gridRef}>
            <AgGridTable<ActivityRow>
              ariaLabel={t('activities.merge.detail.members')}
              height={fixedHeight === null ? 'auto' : `${fixedHeight}px`}
              domLayout={fixedHeight === null ? 'autoHeight' : 'normal'}
              busy={mutations.isSaving}
              rowData={originals}
              pinnedTopRowData={parentRows}
              columnDefs={originalColumns}
              getRowId={({ data: row }) => row.id}
              defaultColDef={originalColDef}
              onCellValueChanged={onCellValueChanged}
              popupParent={dialogElement}
              onGridReady={({ api }) => {
                gridApiRef.current = api
              }}
            />
          </Box>
        </Stack>
      </Dialog.Body>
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
