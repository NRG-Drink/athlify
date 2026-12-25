import { Box, Text } from '@chakra-ui/react'
import type { GridApi, RowClassRules } from 'ag-grid-community'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuActivity } from 'react-icons/lu'
import { graphql, useRelayEnvironment } from 'react-relay'
import { FullWidthBleed } from '../../components/ag-grid/FullWidthBleed'
import { GridEmptyHint } from '../../components/ag-grid/GridEmptyHint'
import { GridToolbar } from '../../components/ag-grid/GridToolbar'
import { InfiniteAgGridTable } from '../../components/ag-grid/InfiniteAgGridTable'
import { handleGridFilterChanged } from '../../components/ag-grid/gridFilterChange'
import { getGridSortModel } from '../../components/ag-grid/gridSortModel'
import { useGridColumnPreferences } from '../../components/ag-grid/useGridColumnPreferences'
import { useGridUrlSync } from '../../components/ag-grid/useGridUrlSync'
import { usePinnedRows } from '../../components/ag-grid/usePinnedRows'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { bucketKey, type ChartGrouping } from '../../lib/aggregate'
import { ACTIVE_ROW_CLASS } from '../dashboard/DashboardTable'
import { useFormat } from '../../i18n/useFormat'
import type { BodyStatsFilterInput } from './__generated__/BodyStatsGridPageQuery.graphql'
import { BodyStatsDataSource } from './BodyStatsDataSource'
import { useBucketLabels } from '../dashboard/useBucketLabels'
import { createBodyStatsColumnDefs } from './BodyStatsGridColumns'
import { defaultOrder, getGridQuery } from './BodyStatsGridQuery'
import {
  BODY_STATS_COLUMN_STORAGE_KEY,
  parseBodyStatsColumnState,
  serializeBodyStatsColumnState,
  type BodyStatsColumnState,
  type BodyStatsFilterModel,
  type BodyStatsSortModel,
} from './BodyStatsGridState'
import { copyBodyStatsRow, type BodyStatsRow } from './BodyStatsGridTypes'
import { useBodyStatsCellEdit } from './useBodyStatsCellEdit'
import { useBodyStatsMutations } from './useBodyStatsMutations'

type BodyStatsGridProps = {
  where: BodyStatsFilterInput | null
  filterModel: BodyStatsFilterModel
  sortModel: BodyStatsSortModel
  columnState: BodyStatsColumnState[]
  resetTableVersion: number
  refreshVersion: number
  createdRow: BodyStatsRow | null
  isCreating: boolean
  onCreate: () => void
  /** Whether measurements exist that the table does not show. */
  filtered: boolean
  onShowAll: () => void
  /** Called after a measurement was edited or deleted, so other views of the data can refresh. */
  onDataChanged: () => void
  onColumnStateChange: (columns: BodyStatsColumnState[]) => void
  onGridStateChange: (filters: BodyStatsFilterModel, sort: BodyStatsSortModel) => void
  /** How the chart groups the measurements; rows of the hovered chart bucket are highlighted. */
  grouping: ChartGrouping
  /** Key of the chart bucket under the pointer, or of the bucket of the hovered row. */
  activeKey: string | undefined
  /** Called with the bucket key of the hovered or focused row, and with undefined when it ends. */
  onActiveKeyChange: (key: string | undefined) => void
}

const pageQuery = graphql`
  query BodyStatsGridPageQuery(
    $first: Int!
    $after: String
    $where: BodyStatsFilterInput
    $order: [BodyStatsSortInput!]
  ) {
    bodyStats(first: $first, after: $after, where: $where, order: $order) {
      totalCount
      nodes {
        id
        date
        weight
        bodyFatPercentage
        musclePercentage
        waterPercentage
        boneMass
        comment
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`

export function BodyStatsGrid({
  where,
  filterModel,
  sortModel,
  columnState,
  resetTableVersion,
  refreshVersion,
  createdRow,
  isCreating,
  onCreate,
  filtered,
  onShowAll,
  onDataChanged,
  onColumnStateChange,
  onGridStateChange,
  grouping,
  activeKey,
  onActiveKeyChange,
}: BodyStatsGridProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const environment = useRelayEnvironment()
  const mutations = useBodyStatsMutations()
  const [loadFailed, setLoadFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [resultCount, setResultCount] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<BodyStatsRow | null>(null)
  const [gridApi, setGridApi] = useState<GridApi<BodyStatsRow> | null>(null)
  const handledRefreshVersion = useRef(refreshVersion)
  const gridRootRef = useRef<HTMLDivElement>(null)
  const activeKeyRef = useRef(activeKey)
  const groupingRef = useRef(grouping)
  const labels = useBucketLabels()
  const bucketKeyOfRow = useCallback(
    (row: BodyStatsRow | undefined) =>
      row ? bucketKey(new Date(row.date), groupingRef.current) : undefined,
    [],
  )
  const rowClassRules = useMemo<RowClassRules<BodyStatsRow>>(
    () => ({
      [ACTIVE_ROW_CLASS]: ({ data }) =>
        activeKeyRef.current !== undefined && bucketKeyOfRow(data) === activeKeyRef.current,
    }),
    [bucketKeyOfRow],
  )

  useEffect(() => {
    const previousKey = activeKeyRef.current
    const previousGrouping = groupingRef.current
    activeKeyRef.current = activeKey
    groupingRef.current = grouping
    if (!gridApi || gridApi.isDestroyed()) return
    if (previousKey === activeKey && previousGrouping === grouping) return
    gridApi.forEachNode((node) => {
      if (!node.data) return
      const date = new Date(node.data.date)
      const was = previousKey !== undefined && bucketKey(date, previousGrouping) === previousKey
      const is = activeKey !== undefined && bucketKey(date, grouping) === activeKey
      if (was === is) return
      // Toggling the class on the row elements leaves an open editor and tooltip alone, which a redraw would close.
      gridRootRef.current
        ?.querySelectorAll(`.ag-row[row-id="${CSS.escape(node.data.id)}"]`)
        .forEach((element) => element.classList.toggle(ACTIVE_ROW_CLASS, is))
    })
  }, [activeKey, grouping, gridApi])
  const {
    rows: pinnedRows,
    ids: pinnedIds,
    toggle: togglePinned,
    add: addPinned,
    update: updatePinned,
    remove: removePinned,
  } = usePinnedRows<BodyStatsRow>(copyBodyStatsRow)

  const [pinnedCreatedRow, setPinnedCreatedRow] = useState<BodyStatsRow | null>(null)
  if (createdRow && createdRow !== pinnedCreatedRow) {
    setPinnedCreatedRow(createdRow)
    addPinned(createdRow)
  }

  const datasource = useMemo(
    () =>
      new BodyStatsDataSource({
        environment,
        pageQuery,
        initialWhere: where,
        initialOrder: defaultOrder,
        getQuery: (sort, filters) => getGridQuery(sort, filters, where),
        onLoadFailed: setLoadFailed,
        onLoadStateChange: setLoading,
        onResultCountChange: setResultCount,
      }),
    [environment, where],
  )

  const reloadRows = useCallback(() => {
    datasource.reset()
    gridApi?.refreshInfiniteCache()
  }, [datasource, gridApi])

  const onBodyStatsUpdated = useCallback(
    (row: BodyStatsRow) => {
      updatePinned(row.id, () => copyBodyStatsRow(row))
      reloadRows()
      onDataChanged()
    },
    [onDataChanged, reloadRows, updatePinned],
  )
  const onBodyStatsGone = useCallback(
    (row: BodyStatsRow) => {
      removePinned(row.id)
      reloadRows()
      onDataChanged()
    },
    [onDataChanged, reloadRows, removePinned],
  )
  const { isUpdating, onCellValueChanged } = useBodyStatsCellEdit(
    onBodyStatsUpdated,
    onBodyStatsGone,
  )

  useEffect(() => {
    if (handledRefreshVersion.current === refreshVersion) return
    handledRefreshVersion.current = refreshVersion
    reloadRows()
  }, [refreshVersion, reloadRows])

  const { persistColumnState, restoreColumnState } = useGridColumnPreferences<
    BodyStatsRow,
    BodyStatsColumnState
  >({
    gridApi,
    storageKey: BODY_STATS_COLUMN_STORAGE_KEY,
    storageLabel: 'Body-Stats',
    columnState,
    parse: parseBodyStatsColumnState,
    serialize: serializeBodyStatsColumnState,
    onColumnStateChange,
  })

  const { applyUrlState, isApplyingUrlState } = useGridUrlSync<BodyStatsRow>({
    gridApi,
    filterModel,
    sortModel,
    resetTableVersion,
    onReset: persistColumnState,
  })

  const deleted = useRef(false)
  const countRef = useRef<HTMLParagraphElement>(null)
  const confirmDelete = useCallback(() => {
    if (!deleting) return
    const { id } = deleting
    deleted.current = false
    mutations.remove(id, {
      onDeleted: () => {
        deleted.current = true
        removePinned(id)
        reloadRows()
        onDataChanged()
      },
      onSettled: () => setDeleting(null),
    })
  }, [deleting, mutations, onDataChanged, reloadRows, removePinned])

  const columnDefs = useMemo(
    () =>
      createBodyStatsColumnDefs({
        t,
        format,
        emptyValue: t('bodyStats.emptyValue'),
        isDeleting: mutations.isDeleting,
        isUpdating,
        pinnedBodyStatsIds: pinnedIds,
        grouping,
        bucketLabel: labels.full,
        onDelete: setDeleting,
        onTogglePin: togglePinned,
      }),
    [format, grouping, isUpdating, labels.full, mutations.isDeleting, pinnedIds, t, togglePinned],
  )

  const saveGridState = useCallback(
    (api: GridApi<BodyStatsRow>) => {
      if (isApplyingUrlState()) return
      onGridStateChange(api.getFilterModel() ?? {}, getGridSortModel(api))
    },
    [isApplyingUrlState, onGridStateChange],
  )

  return (
    <Box display="grid" gap="3">
      {loadFailed && (
        <Text role="alert" color="fg.error">
          {t('bodyStats.loadFailed')}
        </Text>
      )}
      <GridToolbar
        namespace="bodyStats"
        countRef={countRef}
        resultCount={resultCount}
        isCreating={isCreating}
        onCreate={onCreate}
      />
      <FullWidthBleed page="bodyStats">
        <Box
          ref={gridRootRef}
          css={{ [`& .ag-row.${ACTIVE_ROW_CLASS}`]: { bg: 'colorPalette.subtle' } }}
          onMouseLeave={() => onActiveKeyChange(undefined)}
        >
          <InfiniteAgGridTable<BodyStatsRow>
            ariaLabel={t('bodyStats.table.caption')}
            localeNamespace="bodyStats"
            datasource={datasource}
            getRowId={({ data }) => data?.id}
            columnDefs={columnDefs}
            loading={loading}
            rowClassRules={rowClassRules}
            onCellMouseOver={({ data }) => onActiveKeyChange(bucketKeyOfRow(data))}
            onCellFocused={({ api, rowIndex }) =>
              onActiveKeyChange(
                rowIndex === null
                  ? undefined
                  : bucketKeyOfRow(api.getDisplayedRowAtIndex(rowIndex)?.data),
              )
            }
            pinnedTopRowData={pinnedRows.length > 0 ? pinnedRows : undefined}
            emptyHint={
              <GridEmptyHint
                namespace="bodyStats"
                icon={LuActivity}
                filtered={filtered}
                onShowAll={onShowAll}
                onCreate={onCreate}
                isCreating={isCreating}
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
                'Could not clear no-op body stats filters.',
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
        </Box>
      </FullWidthBleed>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (open) return
          deleted.current = false
          setDeleting(null)
        }}
        title={t('bodyStats.delete.title')}
        description={
          deleting
            ? t('bodyStats.delete.description', {
                date: format.date(deleting.date),
                weight: format.measure(deleting.weight, 'kg', 1),
              })
            : ''
        }
        confirmLabel={t('bodyStats.delete.confirm')}
        busy={mutations.isDeleting}
        onConfirm={confirmDelete}
        finalFocusEl={() => (deleted.current ? countRef.current : null)}
      />
    </Box>
  )
}
