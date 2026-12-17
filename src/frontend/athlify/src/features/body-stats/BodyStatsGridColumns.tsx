import { Box, Button } from '@chakra-ui/react'
import { DateTimeCellEditor } from '../../components/ag-grid/PickerCellEditors'
import { GridDateFilter } from '../../components/ag-grid/GridDateFilter'
import type { ColDef, ICellRendererParams } from 'ag-grid-community'
import type { TFunction } from 'i18next'
import { LuPin, LuPinOff, LuTrash2 } from 'react-icons/lu'
import type { Formatter } from '../../i18n/useFormat'
import { parseDateTime } from '../../lib/dates'
import { bucketStart, type ChartGrouping } from '../../lib/aggregate'
import { TableTooltip } from '../../components/ag-grid/TableTooltip'
import { withHeaderHints } from '../../components/ag-grid/tooltipColumns'
import { TruncatedCell } from '../../components/ag-grid/TruncatedCell'
import { parseDecimal } from '../../lib/formValues'
import {
  createGridIdFilterParams,
  createGridRequiredDateFilterParams,
  createGridRequiredNumberFilterParams,
  createGridTextFilterParams,
} from '../../components/ag-grid/GridFilterParams'
import type { BodyStatsRow } from './BodyStatsGridTypes'
import { bodyStatsMetrics } from './bodyStatsMetrics'

type BodyStatsColumnOptions = {
  t: TFunction
  format: Formatter
  emptyValue: string
  isDeleting: boolean
  isUpdating: boolean
  pinnedBodyStatsIds: ReadonlySet<string>
  /** How the chart groups the measurements; the bucket column shows each row's period. */
  grouping: ChartGrouping
  bucketLabel: (start: Date, grouping: ChartGrouping) => string
  onDelete: (row: BodyStatsRow) => void
  onTogglePin: (row: BodyStatsRow) => void
}

function getBodyStatsRowNumber(id: string | undefined): number | null {
  if (!id) return null

  try {
    const match = atob(id).match(/^BodyStats:(\d+)$/)
    return match ? Number(match[1]) : null
  } catch {
    return null
  }
}

export function createBodyStatsColumnDefs({
  t,
  format,
  emptyValue,
  isDeleting,
  isUpdating,
  pinnedBodyStatsIds,
  grouping,
  bucketLabel,
  onDelete,
  onTogglePin,
}: BodyStatsColumnOptions): ColDef<BodyStatsRow>[] {
  const textFilterParams = createGridTextFilterParams(t, 'bodyStats')
  const dateFilterParams = createGridRequiredDateFilterParams('bodyStats')
  const numberFilterParams = createGridRequiredNumberFilterParams(t, 'bodyStats')
  const idFilterParams = createGridIdFilterParams(t, 'bodyStats')

  const metricColumns = bodyStatsMetrics.map(
    ({ key, labelKey, unit, decimals }): ColDef<BodyStatsRow> => ({
      field: key,
      headerName: `${t(labelKey)} (${unit})`,
      filter: 'agNumberColumnFilter',
      filterParams: numberFilterParams,
      type: 'rightAligned',
      minWidth: 100,
      initialWidth: 120,
      valueFormatter: ({ value }) =>
        typeof value === 'number' ? format.number(value, decimals) : emptyValue,
      valueParser: ({ newValue }) => parseDecimal(String(newValue)),
      editable: !isUpdating,
      cellEditor: 'agTextCellEditor',
      cellEditorParams: { useFormatter: false },
    }),
  )

  const columns: ColDef<BodyStatsRow>[] = [
    {
      colId: 'actions',
      headerName: t('bodyStats.columns.actions'),
      minWidth: 100,
      initialWidth: 100,
      initialPinned: 'left',
      filter: false,
      sortable: false,
      cellRenderer: ({ data }: ICellRendererParams<BodyStatsRow>) => {
        if (!data) return null
        const isPinned = pinnedBodyStatsIds.has(data.id)

        return (
          <Box
            display="grid"
            gridTemplateColumns="max-content max-content"
            alignItems="center"
            justifyContent="center"
            gap="1"
          >
            <TableTooltip content={t(isPinned ? 'bodyStats.pin.unpinRow' : 'bodyStats.pin.pinRow')}>
              <Button
                size="xs"
                variant="ghost"
                aria-label={t(isPinned ? 'bodyStats.pin.unpinRow' : 'bodyStats.pin.pinRow')}
                aria-pressed={isPinned}
                disabled={isUpdating}
                onClick={() => onTogglePin(data)}
              >
                {isPinned ? <LuPinOff aria-hidden /> : <LuPin aria-hidden />}
              </Button>
            </TableTooltip>
            <TableTooltip content={t('bodyStats.delete.action')}>
              <Button
                size="xs"
                variant="ghost"
                colorPalette="red"
                aria-label={t('bodyStats.delete.action')}
                disabled={isDeleting}
                onClick={() => onDelete(data)}
              >
                <LuTrash2 aria-hidden />
              </Button>
            </TableTooltip>
          </Box>
        )
      },
    },
    {
      field: 'id',
      headerName: t('bodyStats.columns.id'),
      initialWidth: 100,
      initialHide: true,
      filter: 'agNumberColumnFilter',
      filterParams: idFilterParams,
      initialPinned: 'left',
      valueGetter: ({ data }) => getBodyStatsRowNumber(data?.id),
    },
    {
      field: 'date',
      headerName: t('bodyStats.columns.date'),
      filter: GridDateFilter,
      filterParams: dateFilterParams,
      minWidth: 120,
      initialWidth: 150,
      initialPinned: 'left',
      valueFormatter: ({ value }) => (value ? format.dateTime(value) : emptyValue),
      valueParser: ({ newValue }) => parseDateTime(String(newValue))?.toISOString() ?? newValue,
      editable: !isUpdating,
      cellEditor: DateTimeCellEditor,
      cellEditorParams: { label: t('bodyStats.columns.date') },
      cellEditorPopup: true,
    },
    {
      colId: 'bucket',
      headerName: t('bodyStats.columns.bucket'),
      minWidth: 110,
      initialWidth: 130,
      filter: false,
      sortable: false,
      editable: false,
      valueGetter: ({ data }) =>
        data ? bucketLabel(bucketStart(new Date(data.date), grouping), grouping) : null,
      valueFormatter: ({ value }) => value || emptyValue,
    },
    ...metricColumns,
    {
      field: 'comment',
      headerName: t('bodyStats.columns.comment'),
      filter: 'agTextColumnFilter',
      filterParams: textFilterParams,
      flex: 1,
      minWidth: 240,
      valueFormatter: ({ value }) => value || emptyValue,
      valueParser: ({ newValue }) => String(newValue ?? ''),
      editable: !isUpdating,
      cellEditor: 'agLargeStringCellEditor',
      cellRenderer: TruncatedCell,
    },
  ]

  return withHeaderHints(columns, (columnId) => t(`bodyStats.columnHints.${columnId}`))
}
