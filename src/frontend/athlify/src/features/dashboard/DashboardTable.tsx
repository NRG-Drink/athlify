import { Box, Collapsible, Flex, Heading, Skeleton } from '@chakra-ui/react'
import type {
  ColDef,
  GridApi,
  GridReadyEvent,
  ICellRendererParams,
  IRowNode,
  RowClassRules,
  SortChangedEvent,
} from 'ag-grid-community'
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { AgGridTable as AgGridTableType } from '../../components/ag-grid/AgGridTable'
import { getGridSortModel, sortModelToColumnState } from '../../components/ag-grid/gridSortModel'
import {
  useGridColumnPreferences,
  type GridColumnState,
} from '../../components/ag-grid/useGridColumnPreferences'
import { chipCellStyle } from '../../components/ag-grid/chipCellStyle'
import { withHeaderHints } from '../../components/ag-grid/tooltipColumns'
import { ChipList } from '../../components/TagChips'
import { FoldIndicator } from '../../components/FoldIndicator'
import { FullScreenButton } from '../../components/view-bar/FullScreenButton'
import { useViewportFillHeight } from '../../components/ag-grid/useViewportFillHeight'
import { useFormat } from '../../i18n/useFormat'
import type { SortList } from '../../lib/sort'
import {
  DASHBOARD_COLUMN_STORAGE_KEY,
  dashboardColumnWidths,
  optionalColumnIds,
  parseDashboardColumnState,
  serializeDashboardColumnState,
  type DashboardColumnId,
} from './dashboardTableColumns'
import type { DashboardTableRow } from './dashboardTableRows'
import { defaultDashboardSort } from './dashboardUrlFormat'
import type { TableScroll, TableSync } from './useTableSync'

export interface DashboardTableProps {
  /** Undefined while loading. */
  rows: DashboardTableRow[] | undefined
  busy: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Key of the row that matches the bucket hovered in a chart or in another table. */
  activeKey?: string
  /** Called with the hovered or focused row's key, and with undefined when the pointer leaves. */
  onActiveKeyChange?: (key: string | undefined) => void
  columns: GridColumnState[]
  onColumnsChange: (columns: GridColumnState[]) => void
  /** Sorted columns; empty for the default order. */
  sort: SortList
  onSortChange: (sort: SortList) => void
  /** Keeps this table's scroll position in step with the other compared table. */
  sync?: { tableId: string; channel: TableSync }
  /** Stretches the table to the height of its row, for the stacked layout. */
  fill?: boolean
  /** Heading of the card; the stacked layout shows the range's dates here instead of the default. */
  title?: string
  /** The button that chooses the columns, at the end of the card's title row. */
  columnPicker: ReactNode
  /** In the full screen view: always open, without a card, and ending at the bottom of the window. */
  fullScreen?: boolean
}

/** The grid library loads once there are rows to show, so the chart does not wait for it. */
const AgGridTable = lazy(() =>
  import('../../components/ag-grid/AgGridTable').then((module) => ({
    default: module.AgGridTable,
  })),
) as unknown as typeof AgGridTableType

const FALLBACK_VISIBLE_EVENTS = 1

/** Class of the row that matches the hovered bucket. */
export const ACTIVE_ROW_CLASS = 'dashboard-row-active'

type NumericColumn = {
  id: Exclude<DashboardColumnId, 'period' | 'events'>
  decimals: number
}

const numericColumns: readonly NumericColumn[] = [
  { id: 'count', decimals: 0 },
  { id: 'hours', decimals: 1 },
  { id: 'distance', decimals: 1 },
  { id: 'elevationGain', decimals: 0 },
  { id: 'tss', decimals: 0 },
  { id: 'speed', decimals: 1 },
  { id: 'weight', decimals: 1 },
  { id: 'bodyFat', decimals: 1 },
  { id: 'muscle', decimals: 1 },
  { id: 'water', decimals: 1 },
  { id: 'bone', decimals: 1 },
  { id: 'ctl', decimals: 0 },
  { id: 'atl', decimals: 0 },
  { id: 'tsb', decimals: 0 },
]

const defaultColDef: ColDef<DashboardTableRow> = { resizable: true, sortable: true }

/** The element that scrolls an AG Grid body in both directions (AG Grid 36). */
const GRID_VIEWPORT_SELECTOR = '.ag-grid-viewport'

function applyScroll(root: HTMLElement | null, { top, left }: TableScroll) {
  const viewport = root?.querySelector<HTMLElement>(GRID_VIEWPORT_SELECTOR)
  if (!viewport) return
  if (viewport.scrollTop !== top) viewport.scrollTop = top
  if (viewport.scrollLeft !== left) viewport.scrollLeft = left
}

/** Inline, so it wins over the collapsible's own content styles; a filling table grows with its row. */
const FILL_CONTENT_STYLE = {
  display: 'flex',
  flexDirection: 'column',
  flex: '1 1 auto',
  minHeight: 0,
} as const

/** One row per bucket with activities, body values, fitness and events; columns can be hidden and resized. */
export function DashboardTable({
  rows,
  busy,
  open,
  onOpenChange,
  activeKey,
  onActiveKeyChange,
  columns,
  onColumnsChange,
  sort,
  onSortChange,
  sync,
  fill = false,
  title,
  columnPicker,
  fullScreen = false,
}: DashboardTableProps) {
  const { t, i18n } = useTranslation()
  const format = useFormat()
  const [gridApi, setGridApi] = useState<GridApi<DashboardTableRow> | null>(null)
  const { persistColumnState, restoreColumnState } = useGridColumnPreferences({
    gridApi,
    storageKey: DASHBOARD_COLUMN_STORAGE_KEY,
    storageLabel: 'dashboard',
    columnState: columns,
    parse: parseDashboardColumnState,
    serialize: serializeDashboardColumnState,
    onColumnStateChange: onColumnsChange,
  })
  const label = useCallback((id: DashboardColumnId) => t(`dashboard.table.${id}`), [t])
  const activeKeyRef = useRef(activeKey)
  const rowClassRules = useMemo<RowClassRules<DashboardTableRow>>(
    () => ({ [ACTIVE_ROW_CLASS]: ({ data }) => data?.key === activeKeyRef.current }),
    [],
  )

  useEffect(() => {
    const previous = activeKeyRef.current
    activeKeyRef.current = activeKey
    if (!gridApi || previous === activeKey || gridApi.isDestroyed()) return
    const rowNodes = [previous, activeKey]
      .map((key) => (key === undefined ? undefined : gridApi.getRowNode(key)))
      .filter((node): node is IRowNode<DashboardTableRow> => node !== undefined)
    if (rowNodes.length > 0) gridApi.redrawRows({ rowNodes })
  }, [activeKey, gridApi])

  const gridRootRef = useRef<HTMLDivElement>(null)
  const { ref: viewportRef, height: viewportHeight } = useViewportFillHeight(
    fullScreen && rows !== undefined,
  )
  const tableId = sync?.tableId
  const channel = sync?.channel
  const follow = channel?.follow
  const lead = channel ? () => tableId && channel.lead(tableId) : undefined

  useEffect(() => {
    if (!gridApi || gridApi.isDestroyed()) return
    const shown = sort.length > 0 ? sort : defaultDashboardSort
    if (JSON.stringify(getGridSortModel(gridApi)) === JSON.stringify(shown)) return
    gridApi.applyColumnState({
      state: sortModelToColumnState(shown),
      defaultState: { sort: null },
    })
  }, [gridApi, sort])

  useEffect(() => {
    if (!follow || !tableId) return
    return follow(tableId, (scroll) => applyScroll(gridRootRef.current, scroll))
  }, [follow, tableId])

  const onSortChanged = useCallback(
    ({ api, source }: SortChangedEvent<DashboardTableRow>) => {
      if (source === 'uiColumnSorted') onSortChange(getGridSortModel(api))
    },
    [onSortChange],
  )

  const columnDefs = useMemo<ColDef<DashboardTableRow>[]>(() => {
    const columns: ColDef<DashboardTableRow>[] = [
      {
        colId: 'period',
        field: 'key',
        headerName: label('period'),
        valueFormatter: ({ data }) => data?.period ?? '',
        width: dashboardColumnWidths.period,
        pinned: 'left',
        sort: 'desc',
        sortingOrder: ['desc', 'asc'],
        lockVisible: true,
      },
      ...numericColumns.map(({ id, decimals }): ColDef<DashboardTableRow> => ({
        colId: id,
        field: id,
        headerName: label(id),
        type: 'rightAligned',
        width: dashboardColumnWidths[id],
        hide: optionalColumnIds.includes(id),
        valueFormatter: ({ value }) =>
          typeof value === 'number' ? format.number(value, decimals) : t('dashboard.table.noValue'),
      })),
      {
        colId: 'events',
        field: 'events',
        headerName: label('events'),
        width: dashboardColumnWidths.events,
        cellStyle: chipCellStyle,
        cellRenderer: ({ data }: ICellRendererParams<DashboardTableRow>) =>
          data && data.eventChips.length > 0 ? (
            <ChipList items={data.eventChips} limit={FALLBACK_VISIBLE_EVENTS} />
          ) : null,
      },
    ]
    return withHeaderHints(columns, (columnId) => t(`dashboard.table.columnHints.${columnId}`))
  }, [format, label, t])

  const onGridReady = useCallback(
    ({ api }: GridReadyEvent<DashboardTableRow>) => {
      restoreColumnState(api)
      setGridApi(api)
    },
    [restoreColumnState],
  )

  const skeleton = (
    <Skeleton
      h="clamp(20rem, 60dvh, 36rem)"
      borderRadius="l2"
      role="status"
      aria-busy="true"
      aria-label={t('page.loading')}
    />
  )

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      {...(fill && { display: 'flex', flexDirection: 'column', h: 'full' })}
    >
      <Box
        bg="bg.panel"
        borderWidth={fullScreen ? '0' : '1px'}
        borderRadius="l3"
        p={fullScreen ? '0' : { base: '2', md: '3' }}
        display={fill ? 'flex' : 'grid'}
        flexDirection="column"
        flex={fill ? '1' : undefined}
        gap="3"
      >
        <Flex align="center" justify="space-between" wrap="wrap" columnGap="4" rowGap="2">
          <Heading as="h2" size="lg">
            {fullScreen ? (
              (title ?? t('dashboard.table.title'))
            ) : (
              <Collapsible.Trigger display="flex" gap="2" alignItems="center" textAlign="start">
                <FoldIndicator />
                {title ?? t('dashboard.table.title')}
              </Collapsible.Trigger>
            )}
          </Heading>
          <Flex gap="2" ms="auto">
            <FullScreenButton />
            {columnPicker}
          </Flex>
        </Flex>
        <Collapsible.Content
          _open={{ animation: 'none' }}
          _closed={{ animation: 'none' }}
          style={fill && open ? FILL_CONTENT_STYLE : undefined}
        >
          {open && !rows && skeleton}
          {open && rows && (
            <Box
              display={fill ? 'flex' : 'grid'}
              flexDirection="column"
              flex={fill ? '1' : undefined}
              gap="3"
              css={{ [`& .ag-row.${ACTIVE_ROW_CLASS}`]: { bg: 'colorPalette.subtle' } }}
            >
              <Box
                ref={gridRootRef}
                {...(fill && { position: 'relative', flex: '1', minH: '20rem' })}
                onMouseLeave={() => onActiveKeyChange?.(undefined)}
                onMouseEnter={lead}
                onWheel={lead}
                onPointerDown={lead}
                onTouchStart={lead}
                onKeyDown={lead}
              >
                <Box ref={viewportRef} {...(fill && { position: 'absolute', inset: '0' })}>
                  <Suspense fallback={skeleton}>
                    <AgGridTable<DashboardTableRow>
                      key={i18n.resolvedLanguage}
                      ariaLabel={t('dashboard.table.caption')}
                      height={fill ? '100%' : (viewportHeight ?? 'clamp(20rem, 60dvh, 36rem)')}
                      rowData={rows}
                      busy={busy}
                      columnDefs={columnDefs}
                      defaultColDef={defaultColDef}
                      getRowId={({ data }) => data.key}
                      rowClassRules={rowClassRules}
                      onCellMouseOver={({ data }) => onActiveKeyChange?.(data?.key)}
                      onCellFocused={({ api, rowIndex }) =>
                        onActiveKeyChange?.(
                          rowIndex === null
                            ? undefined
                            : api.getDisplayedRowAtIndex(rowIndex)?.data?.key,
                        )
                      }
                      suppressColumnVirtualisation
                      overlayNoRowsTemplate={t('dashboard.table.empty')}
                      onGridReady={onGridReady}
                      onColumnResized={({ finished, api }) => finished && persistColumnState(api)}
                      onColumnMoved={({ finished, api }) => finished && persistColumnState(api)}
                      onColumnVisible={({ api }) => persistColumnState(api)}
                      onColumnPinned={({ api }) => persistColumnState(api)}
                      onSortChanged={onSortChanged}
                      onBodyScroll={({ top, left }) =>
                        tableId && channel?.publishScroll(tableId, { top, left })
                      }
                    />
                  </Suspense>
                </Box>
              </Box>
            </Box>
          )}
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}
