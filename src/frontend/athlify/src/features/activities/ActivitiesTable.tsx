import { Button, Flex, Text, useBreakpointValue } from '@chakra-ui/react'
import { WahooSyncAction } from '../wahoo/WahooSyncAction'
import { PageActions } from '../../layouts/PageActions'
import type { ColDef, FilterModel, GridApi, GridState } from 'ag-grid-community'
import { LuBike, LuLink } from 'react-icons/lu'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { graphql } from 'react-relay'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { FullWidthBleed } from '../../components/ag-grid/FullWidthBleed'
import { GridEmptyHint } from '../../components/ag-grid/GridEmptyHint'
import { GridToolbar } from '../../components/ag-grid/GridToolbar'
import { InfiniteAgGridTable } from '../../components/ag-grid/InfiniteAgGridTable'
import { handleGridFilterChanged } from '../../components/ag-grid/gridFilterChange'
import { getGridSortModel } from '../../components/ag-grid/gridSortModel'
import { useGridColumnPreferences } from '../../components/ag-grid/useGridColumnPreferences'
import { useGridUrlSync } from '../../components/ag-grid/useGridUrlSync'
import { useAddedNotice } from '../../components/ag-grid/useAddedNotice'
import { useSelectedRows } from '../../components/ag-grid/useSelectedRows'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useFormat } from '../../i18n/useFormat'
import type { FilterOption } from './activityFilters'
import type { ActivityGridFilterModel, ActivityQuery, ActivitySort } from './activityQuery'
import { useActivitiesGridColumns, type BikeRecord } from './ActivitiesGridColumns'
import type { ActivityRow } from './ActivitiesGridTypes'
import {
  ACTIVITIES_COLUMN_STORAGE_KEY,
  parseActivitiesColumnState,
  serializeActivitiesColumnState,
  type ActivitiesColumnState,
} from './ActivitiesGridState'
import { MERGE_PARAM } from './activityMerge'
import { ActivityMergeCreateDialog } from './ActivityMergeCreateDialog'
import { ActivityMergeDialog } from './ActivityMergeDialog'
import { ActivityFormDialog } from './ActivityFormDialog'
import {
  bikeOption,
  gadgetOption,
  selectionOptions,
  tagOption,
  typeOption,
} from './activityPickerOptions'
import { useActivitiesRows } from './useActivitiesRows'
import { useActivityMergeMutations } from './useActivityMergeMutations'
import type { MountableGadget } from './mountedGadgets'
import { useActivityRowActions } from './useActivityRowActions'
import { useReloadOnChangedOrRemoved } from '../../components/ag-grid/useReloadOnChangedOrRemoved'

const pageQuery = graphql`
  query ActivitiesTablePageQuery(
    $first: Int!
    $after: String
    $where: ActivityFilterInput
    $order: [ActivitySortInput!]
  ) {
    activities(first: $first, after: $after, where: $where, order: $order) {
      totalCount
      nodes {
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
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`

/** The table starts with the actions pinned; the originals dialog also pins merge and date. */
const TABLE_PINS = { leftColIds: ['actions'], rightColIds: [] }

/** The columns that appear from a breakpoint on, keyed by the flag that shows them. */
const responsiveColumns = [
  ['showMd', ['description', 'bike']],
  ['showLg', ['elevationGain', 'averageSpeed', 'tss']],
  ['show2xl', ['heartRate', 'effort', 'mood', 'wind', 'gadgets', 'tags']],
] as const

interface ActivitiesTableProps {
  /** The URL-backed query; the grid's own filter and sort model are sent to the server on top of it. */
  query: ActivityQuery
  filterModel: ActivityGridFilterModel
  types: readonly FilterOption[]
  typeRecords: readonly NonNullable<ActivityRow['type']>[]
  onCreateType: (name: string, onCreated: (id: string) => void) => void
  isCreatingType: boolean
  bikes: readonly FilterOption[]
  bikeRecords: readonly BikeRecord[]
  gadgets: readonly FilterOption[]
  gadgetRecords: readonly ActivityRow['gadgets'][number][]
  /** The gadgets with the bicycles they are mounted on. */
  mountable: readonly MountableGadget[]
  tags: readonly FilterOption[]
  tagRecords: readonly ActivityRow['tags'][number][]
  onCreateTag: (name: string, onCreated: (id: string) => void) => void
  isCreatingTag: boolean
  hasMoreBikes: boolean
  hasMoreGadgets: boolean
  hasMoreTags: boolean
  onGridStateChange: (model: ActivityGridFilterModel, sort: ActivitySort) => void
  columnState: ActivitiesColumnState[]
  resetTableVersion: number
  onColumnStateChange: (columns: ActivitiesColumnState[]) => void
  /** The type of the most recent activity: a new one starts with it. */
  latestTypeId?: string | null
  /** Whether filters outside or inside the table narrow the rows. */
  filtered: boolean
  onShowAll: () => void
  onAddedOrRemoved: () => void
  /** A chosen view decides the columns, so a change of screen size leaves them alone. */
  viewChosen: boolean
}

/** Memoized: the page re-renders for its controls, which does not change the rows. */
export const ActivitiesTable = memo(function ActivitiesTable({
  query,
  filterModel,
  types,
  typeRecords,
  onCreateType,
  isCreatingType,
  bikes,
  bikeRecords,
  gadgets,
  gadgetRecords,
  mountable,
  tags,
  tagRecords,
  onCreateTag,
  isCreatingTag,
  hasMoreBikes,
  hasMoreGadgets,
  hasMoreTags,
  onGridStateChange,
  columnState,
  resetTableVersion,
  onColumnStateChange,
  latestTypeId,
  filtered,
  onShowAll,
  onAddedOrRemoved,
  viewChosen,
}: ActivitiesTableProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const showMd = useBreakpointValue({ base: false, md: true }, { ssr: false }) ?? true
  const showLg = useBreakpointValue({ base: false, lg: true }, { ssr: false }) ?? true
  const show2xl = useBreakpointValue({ base: false, '2xl': true }, { ssr: false }) ?? true
  const [gridApi, setGridApi] = useState<GridApi<ActivityRow> | null>(null)
  const shownByBreakpoint = useRef({ showMd, showLg, show2xl })
  const countRef = useRef<HTMLParagraphElement>(null)
  const { sort } = query

  const { datasource, loading, loadFailed, result, reloadRows } = useActivitiesRows({
    pageQuery,
    query,
    gridApi,
  })

  useReloadOnChangedOrRemoved(typeRecords, reloadRows)
  useReloadOnChangedOrRemoved(tagRecords, reloadRows)

  const reloadImported = useCallback(() => {
    reloadRows()
    onAddedOrRemoved()
  }, [onAddedOrRemoved, reloadRows])

  const {
    rows: selectedRows,
    ids: selectedIds,
    toggle: toggleSelected,
    deselect,
    clear: clearSelection,
  } = useSelectedRows<ActivityRow>()
  const forgetActivity = useCallback((id: string) => deselect([id]), [deselect])

  /** The open form: without a row it adds an activity. */
  const [form, setForm] = useState<{ row?: ActivityRow } | null>(null)
  const openAddForm = useCallback(() => setForm({}), [])
  const openDetails = useCallback((row: ActivityRow) => setForm({ row }), [])
  const noteAdded = useAddedNotice(result, 'activities', openDetails)

  const actions = useActivityRowActions({
    reloadRows,
    onAddedOrRemoved,
    onRemoved: forgetActivity,
    mountable,
  })

  const formRow = form?.row
  const formChoices = useMemo(
    () => ({
      types: selectionOptions(typeRecords, formRow?.type ? [formRow.type] : [], typeOption),
      bikes: selectionOptions(bikeRecords, formRow?.bike ? [formRow.bike] : [], bikeOption),
      gadgets: selectionOptions(gadgetRecords, formRow?.gadgets ?? [], gadgetOption),
      tags: selectionOptions(tagRecords, formRow?.tags ?? [], tagOption),
    }),
    [bikeRecords, formRow, gadgetRecords, tagRecords, typeRecords],
  )

  const [creatingMerge, setCreatingMerge] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const openMergeId = searchParams.get(MERGE_PARAM)
  const setSearchParamsRef = useRef(setSearchParams)
  useEffect(() => {
    setSearchParamsRef.current = setSearchParams
  }, [setSearchParams])
  const openMerge = useCallback(
    (id: string) =>
      setSearchParamsRef.current((params) => {
        const next = new URLSearchParams(params)
        next.set(MERGE_PARAM, id)
        return next
      }),
    [],
  )
  const mergeMutations = useActivityMergeMutations()
  const closeMerge = useCallback(
    () =>
      setSearchParams(
        (params) => {
          const next = new URLSearchParams(params)
          next.delete(MERGE_PARAM)
          return next
        },
        { replace: true },
      ),
    [setSearchParams],
  )

  const columnDefs = useActivitiesGridColumns({
    t,
    format,
    showMd,
    showLg,
    show2xl,
    isUpdating: actions.isUpdating,
    types,
    typeRecords,
    onCreateType,
    isCreatingType,
    bikes,
    bikeRecords,
    gadgets,
    gadgetRecords,
    tags,
    tagRecords,
    onCreateTag,
    isCreatingTag,
    hasMoreBikes,
    hasMoreGadgets,
    hasMoreTags,
    onOpenDetails: openDetails,
    onDelete: actions.requestDelete,
    onOpenMerge: openMerge,
    selectedActivityIds: selectedIds,
    onToggleSelected: toggleSelected,
  })

  useEffect(() => {
    if (!gridApi) return
    const shown = shownByBreakpoint.current
    const next = { showMd, showLg, show2xl }
    for (const [flag, columns] of responsiveColumns) {
      if (!viewChosen && shown[flag] !== next[flag]) {
        gridApi.setColumnsVisible([...columns], next[flag])
      }
    }
    shownByBreakpoint.current = next
  }, [gridApi, show2xl, showLg, showMd, viewChosen])

  const { persistColumnState, restoreColumnState } = useGridColumnPreferences<
    ActivityRow,
    ActivitiesColumnState
  >({
    gridApi,
    storageKey: ACTIVITIES_COLUMN_STORAGE_KEY,
    storageLabel: 'Activities',
    columnState,
    parse: parseActivitiesColumnState,
    serialize: serializeActivitiesColumnState,
    onColumnStateChange,
  })

  const mergeVisible = !columnState.some(({ colId, hide }) => colId === 'merge' && hide)

  useEffect(() => {
    if (!mergeVisible) clearSelection()
  }, [mergeVisible, clearSelection])

  const { isApplyingUrlState } = useGridUrlSync<ActivityRow>({
    gridApi,
    filterModel,
    sortModel: sort,
    resetTableVersion,
  })

  const [initialState] = useState<GridState>(() => ({
    partialColumnState: true,
    columnPinning: TABLE_PINS,
    sort: { sortModel: sort.map(({ colId, sort: direction }) => ({ colId, sort: direction })) },
    filter: { filterModel: filterModel as FilterModel },
  }))

  const defaultColDef = useMemo<ColDef<ActivityRow>>(
    () => ({
      resizable: true,
      sortable: true,
      filter: true,
      suppressHeaderMenuButton: false,
      minWidth: 100,
    }),
    [],
  )

  const deleteDescription = (row: ActivityRow) =>
    t('activities.delete.description', {
      context: row.source === 'MERGED' ? 'merged' : undefined,
      date: format.date(row.date),
      name: row.name || row.description || row.type?.name || t('activities.untyped'),
    })

  return (
    <Flex direction="column" gap="3">
      {loadFailed && (
        <Flex align="center" justify="space-between" gap="3" wrap="wrap">
          <Text role="alert" color="fg.error">
            {t('activities.loadFailed')}
          </Text>
          <Button size="sm" variant="outline" onClick={reloadRows}>
            {t('page.retry')}
          </Button>
        </Flex>
      )}
      <GridToolbar
        namespace="activities"
        countRef={countRef}
        resultCount={result?.count ?? null}
        onCreate={openAddForm}
        actions={
          mergeVisible && (
            <Button
              size="sm"
              variant="outline"
              disabled={selectedRows.length < 2}
              onClick={() => setCreatingMerge(true)}
            >
              <LuLink aria-hidden />
              {t('activities.merge.action', { count: selectedRows.length })}
            </Button>
          )
        }
      />
      <PageActions slot="header" order={2}>
        <WahooSyncAction onImported={reloadImported} />
      </PageActions>
      <FullWidthBleed page="activities">
        <InfiniteAgGridTable<ActivityRow>
          fillViewport
          ariaLabel={t('activities.table.caption')}
          localeNamespace="activities"
          datasource={datasource}
          getRowId={({ data }) => data?.id}
          columnDefs={columnDefs}
          headerHeight={48}
          defaultColDef={defaultColDef}
          loading={loading}
          emptyHint={
            <GridEmptyHint
              namespace="activities"
              icon={LuBike}
              filtered={filtered}
              onShowAll={onShowAll}
              onCreate={openAddForm}
            />
          }
          localeText={{ noRowsToShow: t('activities.empty.filteredTitle') }}
          initialState={initialState}
          onGridReady={({ api }) => {
            setGridApi(api)
            restoreColumnState(api)
          }}
          onFilterChanged={({ api }) =>
            handleGridFilterChanged(
              api,
              () => {
                if (!isApplyingUrlState()) {
                  onGridStateChange(api.getFilterModel() ?? {}, getGridSortModel(api))
                }
              },
              'Could not clear no-op activity filters.',
            )
          }
          onSortChanged={({ api }) => {
            if (!isApplyingUrlState()) {
              onGridStateChange(
                { ...filterModel, ...(api.getFilterModel() ?? {}) },
                getGridSortModel(api),
              )
            }
          }}
          onCellValueChanged={actions.onCellValueChanged}
          onColumnMoved={({ api }) => persistColumnState(api)}
          onColumnVisible={({ api }) => persistColumnState(api)}
          onColumnPinned={({ api }) => persistColumnState(api)}
          onColumnResized={({ api, finished }) => {
            if (finished) persistColumnState(api)
          }}
        />
      </FullWidthBleed>
      {creatingMerge && (
        <ActivityMergeCreateDialog
          open
          onOpenChange={setCreatingMerge}
          activities={selectedRows}
          busy={mergeMutations.isMerging}
          onSubmit={() =>
            mergeMutations.merge(
              selectedRows.map(({ id }) => id),
              {
                onSuccess: () => {
                  setCreatingMerge(false)
                  clearSelection()
                  reloadRows()
                },
              },
            )
          }
        />
      )}
      {form && (
        <ActivityFormDialog
          activity={form.row}
          latestTypeId={latestTypeId}
          types={formChoices.types}
          bikes={formChoices.bikes}
          gadgets={formChoices.gadgets}
          mountable={mountable}
          tags={formChoices.tags}
          onClose={() => setForm(null)}
          onSaved={(added) => {
            if (added) noteAdded(added)
            reloadRows()
            if (added) onAddedOrRemoved()
          }}
          onDeleted={() => {
            if (form.row) forgetActivity(form.row.id)
            reloadRows()
            onAddedOrRemoved()
          }}
          focusAfterDelete={() => countRef.current}
        />
      )}
      <ActivityMergeDialog
        mergedId={openMergeId}
        selectedRows={selectedRows}
        columnDefs={columnDefs}
        onCellValueChanged={actions.onCellValueChanged}
        onClose={closeMerge}
        onChanged={reloadRows}
        onRowsGone={deselect}
      />
      <ConfirmDialog
        open={actions.deleting !== null}
        onOpenChange={(open) => !open && actions.cancelDelete()}
        title={t('activities.delete.title')}
        description={actions.deleting ? deleteDescription(actions.deleting) : ''}
        confirmLabel={t('activities.delete.confirm')}
        busy={actions.isDeleting}
        onConfirm={actions.confirmDelete}
        finalFocusEl={() => (actions.wasDeleted() ? countRef.current : null)}
      />
    </Flex>
  )
})
