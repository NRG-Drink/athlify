import { Box, Button, Collapsible, Flex, Heading } from '@chakra-ui/react'
import type {
  ColDef,
  GridApi,
  GridReadyEvent,
  ICellRendererParams,
  IRowNode,
  RowClassRules,
  SortChangedEvent,
} from 'ag-grid-community'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronRight } from 'react-icons/lu'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import { GridColumnPicker } from '../../components/ag-grid/GridColumnPicker'
import { chipCellStyle } from '../../components/ag-grid/chipCellStyle'
import { withHeaderHints } from '../../components/ag-grid/tooltipColumns'
import { ChipList } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import {
  DASHBOARD_COLUMN_STORAGE_KEY,
  dashboardColumnIds,
  optionalColumnIds,
  parseDashboardColumnState,
  serializeDashboardColumnState,
  type DashboardColumnId,
} from './dashboardTableColumns'
import type { DashboardTableRow } from './dashboardTableRows'
import type { TableColumns, TableScroll, TableSort, TableSync } from './useTableSync'

export interface DashboardTableProps {
  rows: DashboardTableRow[]
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Key of the row that matches the bucket hovered in a chart or in another table. */
  activeKey?: string
  /** Called with the hovered or focused row's key, and with undefined when the pointer leaves. */
  onActiveKeyChange?: (key: string | undefined) => void
  /** Keeps this table's scroll position and sort in step with the other compared table. */
  sync?: { tableId: string; channel: TableSync }
  /** Stretches the table to the height of its row, for the stacked layout. */
  fill?: boolean
  /** Heading of the card; the stacked layout shows the range's dates here instead of the default. */
  title?: string
}

const FALLBACK_VISIBLE_EVENTS = 1

/** Class of the row that matches the hovered bucket. */
export const ACTIVE_ROW_CLASS = 'dashboard-row-active'

type NumericColumn = {
  id: Exclude<DashboardColumnId, 'period' | 'events'>
  decimals: number
  width: number
}

const numericColumns: readonly NumericColumn[] = [
  { id: 'count', decimals: 0, width: 110 },
  { id: 'hours', decimals: 1, width: 100 },
  { id: 'distance', decimals: 1, width: 120 },
  { id: 'elevationGain', decimals: 0, width: 120 },
  { id: 'tss', decimals: 0, width: 90 },
  { id: 'speed', decimals: 1, width: 110 },
  { id: 'weight', decimals: 1, width: 120 },
  { id: 'bodyFat', decimals: 1, width: 120 },
  { id: 'muscle', decimals: 1, width: 120 },
  { id: 'water', decimals: 1, width: 120 },
  { id: 'bone', decimals: 1, width: 120 },
  { id: 'ctl', decimals: 0, width: 120 },
  { id: 'atl', decimals: 0, width: 100 },
  { id: 'tsb', decimals: 0, width: 100 },
]

const defaultColDef: ColDef<DashboardTableRow> = { resizable: true, sortable: true }

function readSort(api: GridApi<DashboardTableRow>): TableSort {
  return api
    .getColumnState()
    .filter((column) => column.sort)
    .sort((a, b) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0))
    .map(({ colId, sort }) => ({ colId, sort: sort as 'asc' | 'desc' }))
}

/** The element that scrolls an AG Grid body in both directions (AG Grid 36). */
const GRID_VIEWPORT_SELECTOR = '.ag-grid-viewport'

function readColumns(api: GridApi<DashboardTableRow>): TableColumns {
  return api.getColumnState().map(({ colId, width, hide }) => ({
    colId,
    width: width ?? undefined,
    hide: !!hide,
  }))
}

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

function readStoredColumnState() {
  try {
    return parseDashboardColumnState(window.localStorage.getItem(DASHBOARD_COLUMN_STORAGE_KEY))
  } catch (error) {
    console.error('Could not restore the dashboard column preferences.', error)
    return []
  }
}

/** One row per bucket with activities, body values, fitness and events; columns can be hidden and resized. */
export function DashboardTable({
  rows,
  open,
  onOpenChange,
  activeKey,
  onActiveKeyChange,
  sync,
  fill = false,
  title,
}: DashboardTableProps) {
  const { t, i18n } = useTranslation()
  const format = useFormat()
  const [gridApi, setGridApi] = useState<GridApi<DashboardTableRow> | null>(null)
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    dashboardColumnIds.filter((id) => !optionalColumnIds.includes(id)),
  )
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
  const tableId = sync?.tableId
  const channel = sync?.channel
  const sharedSort = channel?.sort
  const follow = channel?.follow
  const lead = channel ? () => tableId && channel.lead(tableId) : undefined

  useEffect(() => {
    if (!gridApi || !sharedSort || gridApi.isDestroyed()) return
    if (JSON.stringify(readSort(gridApi)) === JSON.stringify(sharedSort)) return
    gridApi.applyColumnState({
      state: sharedSort.map(({ colId, sort }, sortIndex) => ({ colId, sort, sortIndex })),
      defaultState: { sort: null },
    })
  }, [gridApi, sharedSort])

  const onSortChanged = useCallback(
    ({ api, source }: SortChangedEvent<DashboardTableRow>) => {
      if (source === 'uiColumnSorted') channel?.setSort(readSort(api))
    },
    [channel],
  )

  const columnDefs = useMemo<ColDef<DashboardTableRow>[]>(() => {
    const columns: ColDef<DashboardTableRow>[] = [
      {
        colId: 'period',
        field: 'key',
        headerName: label('period'),
        valueFormatter: ({ data }) => data?.period ?? '',
        width: 150,
        pinned: 'left',
        sort: 'desc',
        lockVisible: true,
      },
      ...numericColumns.map(({ id, decimals, width }): ColDef<DashboardTableRow> => ({
        colId: id,
        field: id,
        headerName: label(id),
        type: 'rightAligned',
        width,
        hide: optionalColumnIds.includes(id),
        valueFormatter: ({ value }) =>
          typeof value === 'number' ? format.number(value, decimals) : t('dashboard.table.noValue'),
      })),
      {
        colId: 'events',
        field: 'events',
        headerName: label('events'),
        width: 240,
        cellStyle: chipCellStyle,
        cellRenderer: ({ data }: ICellRendererParams<DashboardTableRow>) =>
          data && data.eventChips.length > 0 ? (
            <ChipList items={data.eventChips} limit={FALLBACK_VISIBLE_EVENTS} />
          ) : null,
      },
    ]
    return withHeaderHints(columns, (columnId) => t(`dashboard.table.columnHints.${columnId}`))
  }, [format, label, t])

  const readColumnState = useCallback((api: GridApi<DashboardTableRow>) => {
    const state = api.getColumnState()
    setVisibleColumns(state.filter(({ hide }) => !hide).map(({ colId }) => colId))
    return state
  }, [])

  const persistColumnState = useCallback(
    (api: GridApi<DashboardTableRow>) => {
      const state = readColumnState(api)
      try {
        window.localStorage.setItem(
          DASHBOARD_COLUMN_STORAGE_KEY,
          serializeDashboardColumnState(state),
        )
      } catch (error) {
        console.error('Could not save the dashboard column preferences.', error)
      }
    },
    [readColumnState],
  )

  useEffect(() => {
    if (!follow || !tableId) return
    return follow(tableId, {
      scroll: (scroll) => applyScroll(gridRootRef.current, scroll),
      columns: (columns) => {
        if (!gridApi || gridApi.isDestroyed()) return
        gridApi.applyColumnState({ state: [...columns], applyOrder: true })
        persistColumnState(gridApi)
      },
    })
  }, [follow, tableId, gridApi, persistColumnState])

  const publishColumns = channel?.publishColumns
  const shareColumns = useCallback(
    (api: GridApi<DashboardTableRow>) => {
      persistColumnState(api)
      if (tableId) publishColumns?.(tableId, readColumns(api))
    },
    [persistColumnState, publishColumns, tableId],
  )

  const onGridReady = useCallback(
    ({ api }: GridReadyEvent<DashboardTableRow>) => {
      const stored = readStoredColumnState()
      if (stored.length > 0) api.applyColumnState({ state: stored, applyOrder: true })
      readColumnState(api)
      setGridApi(api)
    },
    [readColumnState],
  )

  const resetColumns = () => {
    if (!gridApi) return
    gridApi.resetColumnState()
    shareColumns(gridApi)
    channel?.setSort(readSort(gridApi))
  }

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      {...(fill && { display: 'flex', flexDirection: 'column', h: 'full' })}
    >
      <Box
        bg="bg.panel"
        borderWidth="1px"
        borderRadius="l3"
        p={{ base: '2', md: '3' }}
        display={fill ? 'flex' : 'grid'}
        flexDirection="column"
        flex={fill ? '1' : undefined}
        gap="3"
      >
        <Flex align="center" justify="space-between" wrap="wrap" columnGap="4" rowGap="2">
          <Heading as="h2" size="lg">
            <Collapsible.Trigger display="flex" gap="2" alignItems="center" textAlign="start">
              <Collapsible.Indicator
                transition="transform 0.2s"
                _open={{ transform: 'rotate(90deg)' }}
              >
                <LuChevronRight aria-hidden />
              </Collapsible.Indicator>
              {title ?? t('dashboard.table.title')}
            </Collapsible.Trigger>
          </Heading>
          {open && (
            <Flex gap="2" wrap="wrap">
              <GridColumnPicker
                visibleColumns={visibleColumns}
                columns={dashboardColumnIds
                  .filter((id) => id !== 'period')
                  .map((id) => ({ id, label: label(id) }))}
                openLabel={t('dashboard.table.columnPicker.open')}
                dialogLabel={t('dashboard.table.columnPicker.label')}
                onColumnVisibleChange={(column, visible) => {
                  if (!gridApi) return
                  gridApi.setColumnsVisible([column], visible)
                  shareColumns(gridApi)
                }}
              />
              <Button size="sm" variant="outline" onClick={resetColumns}>
                {t('dashboard.table.columnPicker.reset')}
              </Button>
            </Flex>
          )}
        </Flex>
        <Collapsible.Content
          _open={{ animation: 'none' }}
          _closed={{ animation: 'none' }}
          style={fill && open ? FILL_CONTENT_STYLE : undefined}
        >
          {open && (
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
                <Box {...(fill && { position: 'absolute', inset: '0' })}>
                  <AgGridTable<DashboardTableRow>
                    key={i18n.resolvedLanguage}
                    ariaLabel={t('dashboard.table.caption')}
                    height={fill ? '100%' : 'clamp(20rem, 60dvh, 36rem)'}
                    rowData={rows}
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
                    onColumnResized={({ finished, api, source }) =>
                      finished &&
                      (source.startsWith('ui') ? shareColumns(api) : persistColumnState(api))
                    }
                    onColumnMoved={({ finished, api, source }) =>
                      finished &&
                      (source.startsWith('ui') ? shareColumns(api) : persistColumnState(api))
                    }
                    onSortChanged={onSortChanged}
                    onBodyScroll={({ top, left }) =>
                      tableId && channel?.publishScroll(tableId, { top, left })
                    }
                  />
                </Box>
              </Box>
            </Box>
          )}
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}
