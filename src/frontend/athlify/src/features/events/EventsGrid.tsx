import { Box, Text } from '@chakra-ui/react'
import type { GridApi } from 'ag-grid-community'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuCalendarDays, LuPackage } from 'react-icons/lu'
import { graphql, useMutation, useRelayEnvironment } from 'react-relay'
import { FullWidthBleed } from '../../components/ag-grid/FullWidthBleed'
import { GridEmptyHint } from '../../components/ag-grid/GridEmptyHint'
import { GridToolbar } from '../../components/ag-grid/GridToolbar'
import { InfiniteAgGridTable } from '../../components/ag-grid/InfiniteAgGridTable'
import { handleGridFilterChanged } from '../../components/ag-grid/gridFilterChange'
import { getGridSortModel } from '../../components/ag-grid/gridSortModel'
import { useGridColumnPreferences } from '../../components/ag-grid/useGridColumnPreferences'
import { useGridUrlSync } from '../../components/ag-grid/useGridUrlSync'
import { useReloadOnChangedOrRemoved } from '../../components/ag-grid/useReloadOnChangedOrRemoved'
import { useAddedNotice } from '../../components/ag-grid/useAddedNotice'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { toaster } from '../../components/ui/toaster'
import { useFormat } from '../../i18n/useFormat'
import { equipmentLabel, equipmentOptionLabel } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import type { EventFilterInput } from './__generated__/EventsManagementPageQuery.graphql'
import type { EventsGridDeleteMutation } from './__generated__/EventsGridDeleteMutation.graphql'
import { EventsDataSource } from './EventsDataSource'
import {
  createEventsColumnDefs,
  formatEventDate,
  type EventTagRecord,
  type EventTypeRecord,
} from './EventsGridColumns'
import { defaultOrder, getGridQuery } from './EventsGridQuery'
import type { EventsRow } from './EventsGridTypes'
import {
  EVENTS_COLUMN_STORAGE_KEY,
  parseEventsColumnState,
  serializeEventsColumnState,
  type EventsColumnState,
  type EventsFilterModel,
  type EventsSortModel,
} from './EventsGridState'
import type { EventEquipmentRecord } from './eventEquipment'
import { EventFormDialog } from './EventFormDialog'
import { selectionOptions, tagOption, typeOption } from '../activities/activityPickerOptions'
import { useEventsCellEdit } from './useEventsCellEdit'

type EventsGridProps = {
  where: EventFilterInput | null
  filterModel: EventsFilterModel
  sortModel: EventsSortModel
  columnState: EventsColumnState[]
  resetTableVersion: number
  types: readonly EventTypeRecord[]
  onCreateType: (name: string, onCreated: (id: string) => void) => void
  isCreatingType: boolean
  tags: readonly EventTagRecord[]
  equipment: readonly EventEquipmentRecord[]
  onCreateTag: (name: string, onCreated: (id: string) => void) => void
  isCreatingTag: boolean
  onColumnStateChange: (columns: EventsColumnState[]) => void
  onGridStateChange: (filters: EventsFilterModel, sort: EventsSortModel) => void
  /** Whether filters can be the reason that nothing is shown. */
  filtered: boolean
  onShowAll: () => void
  onAddedOrRemoved: () => void
}

const pageQuery = graphql`
  query EventsManagementPageQuery(
    $first: Int!
    $after: String
    $where: EventFilterInput
    $order: [EventSortInput!]
  ) {
    events(first: $first, after: $after, where: $where, order: $order) {
      totalCount
      nodes {
        id
        name
        startDate
        endDate
        description
        type {
          id
          name
          color
        }
        tags {
          id
          name
        }
        equipment {
          __typename
          id
          brand
          model
          nickname
          deactivationDate
        }
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`

const deleteMutation = graphql`
  mutation EventsGridDeleteMutation($id: ID!) {
    deleteEvent(id: $id)
  }
`

export function EventsGrid({
  where,
  filterModel,
  sortModel,
  columnState,
  resetTableVersion,
  types,
  onCreateType,
  isCreatingType,
  tags,
  equipment,
  onCreateTag,
  isCreatingTag,
  onColumnStateChange,
  onGridStateChange,
  filtered,
  onShowAll,
  onAddedOrRemoved,
}: EventsGridProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const environment = useRelayEnvironment()
  const [commitDelete, isDeleting] = useMutation<EventsGridDeleteMutation>(deleteMutation)
  const [loadFailed, setLoadFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState<{ count: number } | null>(null)
  const onResultCountChange = useCallback((count: number) => setResult({ count }), [])
  /** The open form: without a row it adds an event. */
  const [form, setForm] = useState<{ row?: EventsRow } | null>(null)
  const openAddForm = useCallback(() => setForm({}), [])
  const openDetails = useCallback((row: EventsRow) => setForm({ row }), [])
  const noteAdded = useAddedNotice(result, 'events', openDetails)
  const [deleting, setDeleting] = useState<EventsRow | null>(null)
  const deleted = useRef(false)
  const countRef = useRef<HTMLParagraphElement>(null)
  const [gridApi, setGridApi] = useState<GridApi<EventsRow> | null>(null)
  const datasource = useMemo(
    () =>
      new EventsDataSource({
        environment,
        pageQuery,
        initialWhere: where,
        initialOrder: defaultOrder,
        getQuery: (sort, filters) => getGridQuery(sort, filters, where),
        onLoadFailed: setLoadFailed,
        onLoadStateChange: setLoading,
        onResultCountChange,
      }),
    [environment, onResultCountChange, where],
  )

  const reloadRows = useCallback(() => {
    datasource.reset()
    gridApi?.refreshInfiniteCache()
  }, [datasource, gridApi])
  useReloadOnChangedOrRemoved(types, reloadRows)
  useReloadOnChangedOrRemoved(tags, reloadRows)
  const shownEquipment = useMemo(
    () =>
      equipment.map((item) => ({
        id: item.id,
        name: `${equipmentLabel(item)}|${item.deactivationDate ?? ''}`,
      })),
    [equipment],
  )
  useReloadOnChangedOrRemoved(shownEquipment, reloadRows)

  const { isUpdating, onCellValueChanged } = useEventsCellEdit(reloadRows)

  const { persistColumnState, restoreColumnState } = useGridColumnPreferences<
    EventsRow,
    EventsColumnState
  >({
    gridApi,
    storageKey: EVENTS_COLUMN_STORAGE_KEY,
    storageLabel: 'My Events',
    columnState,
    parse: parseEventsColumnState,
    serialize: serializeEventsColumnState,
    onColumnStateChange,
  })

  const { applyUrlState, isApplyingUrlState } = useGridUrlSync<EventsRow>({
    gridApi,
    filterModel,
    sortModel,
    resetTableVersion,
    onReset: persistColumnState,
  })

  const confirmDelete = useCallback(() => {
    if (!deleting) return
    const { id } = deleting
    deleted.current = false
    commitDelete({
      variables: { id },
      onCompleted: (_response, errors) => {
        setDeleting(null)
        if (errors?.length) {
          toaster.create({ type: 'error', title: t('events.delete.failed') })
          return
        }
        deleted.current = true
        setForm(null)
        reloadRows()
        onAddedOrRemoved()
        toaster.create({ type: 'success', title: t('events.delete.success') })
      },
      onError: () => {
        setDeleting(null)
        toaster.create({ type: 'error', title: t('events.delete.failed') })
      },
    })
  }, [deleting, commitDelete, reloadRows, onAddedOrRemoved, t])

  const formRow = form?.row
  const formChoices = useMemo(() => {
    const todayKey = localDateKey(new Date())
    return {
      types: selectionOptions(types, formRow?.type ? [formRow.type] : [], typeOption),
      tags: selectionOptions<EventTagRecord>(tags, formRow?.tags ?? [], tagOption),
      equipment: selectionOptions<EventEquipmentRecord>(
        equipment,
        formRow?.equipment ? [formRow.equipment] : [],
        (item) => ({
          label: equipmentOptionLabel(item, todayKey, t),
          visual: item.__typename === 'Gadget' ? <LuPackage aria-hidden /> : <LuBike aria-hidden />,
        }),
      ).map((option) => ({
        ...option,
        kind:
          [formRow?.equipment, ...equipment].find((item) => item?.id === option.id)?.__typename ??
          '',
      })),
    }
  }, [equipment, formRow, t, tags, types])

  const columnDefs = useMemo(
    () =>
      createEventsColumnDefs({
        t,
        formatDate: format.date,
        emptyValue: t('events.emptyValue'),
        isDeleting,
        isUpdating,
        onDelete: setDeleting,
        onOpenDetails: openDetails,
        types,
        onCreateType,
        isCreatingType,
        tags,
        equipment,
        onCreateTag,
        isCreatingTag,
      }),
    [
      format.date,
      isCreatingTag,
      isCreatingType,
      isDeleting,
      equipment,
      isUpdating,
      onCreateTag,
      onCreateType,
      openDetails,
      t,
      tags,
      types,
    ],
  )

  const saveGridState = useCallback(
    (api: GridApi<EventsRow>) => {
      if (isApplyingUrlState()) return
      onGridStateChange(api.getFilterModel() ?? {}, getGridSortModel(api))
    },
    [isApplyingUrlState, onGridStateChange],
  )

  return (
    <Box display="grid" gap="3">
      {loadFailed && (
        <Text role="alert" color="fg.error">
          {t('events.loadFailed')}
        </Text>
      )}
      <GridToolbar
        namespace="events"
        countRef={countRef}
        resultCount={result?.count ?? null}
        onCreate={openAddForm}
      />
      <FullWidthBleed page="events">
        <InfiniteAgGridTable<EventsRow>
          fillViewport
          ariaLabel={t('events.table.caption')}
          localeNamespace="events"
          datasource={datasource}
          getRowId={({ data }) => data?.id}
          columnDefs={columnDefs}
          loading={loading}
          emptyHint={
            <GridEmptyHint
              namespace="events"
              icon={LuCalendarDays}
              filtered={filtered}
              onShowAll={onShowAll}
              onCreate={openAddForm}
            />
          }
          onGridReady={({ api }) => {
            setGridApi(api)
            restoreColumnState(api)
            applyUrlState(api)
          }}
          onFilterChanged={({ api }) =>
            handleGridFilterChanged(
              api,
              () => saveGridState(api),
              'Could not clear no-op event filters.',
            )
          }
          onSortChanged={({ api }) => saveGridState(api)}
          onCellValueChanged={onCellValueChanged}
          onColumnMoved={({ api }) => persistColumnState(api)}
          onColumnVisible={({ api }) => persistColumnState(api)}
          onColumnPinned={({ api }) => persistColumnState(api)}
          onColumnResized={({ api, finished }) => {
            if (finished) persistColumnState(api)
          }}
        />
      </FullWidthBleed>
      {form && (
        <EventFormDialog
          row={form.row}
          types={formChoices.types}
          tags={formChoices.tags}
          equipment={formChoices.equipment}
          hidden={deleting !== null}
          onClose={() => setForm(null)}
          onSaved={(added) => {
            if (added) noteAdded(added)
            reloadRows()
            if (added) onAddedOrRemoved()
          }}
          onDelete={setDeleting}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (open) return
          deleted.current = false
          setDeleting(null)
        }}
        title={t('events.delete.title')}
        description={
          deleting
            ? t('events.delete.description', {
                name: deleting.name,
                date: formatEventDate(deleting.startDate, format.date, t('events.emptyValue')),
              })
            : ''
        }
        confirmLabel={t('events.delete.confirm')}
        busy={isDeleting}
        onConfirm={confirmDelete}
        finalFocusEl={() => (deleted.current ? countRef.current : null)}
      />
    </Box>
  )
}
