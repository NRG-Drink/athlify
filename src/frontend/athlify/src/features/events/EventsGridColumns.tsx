import { Box, Button } from '@chakra-ui/react'
import { DateCellEditor } from '../../components/ag-grid/PickerCellEditors'
import { GridDateFilter } from '../../components/ag-grid/GridDateFilter'
import type { ColDef, ICellRendererParams } from 'ag-grid-community'
import type { TFunction } from 'i18next'
import { LuPin, LuPinOff, LuTrash2 } from 'react-icons/lu'
import { parseDate } from '../../lib/dates'
import { TableTooltip } from '../../components/ag-grid/TableTooltip'
import { withHeaderHints } from '../../components/ag-grid/tooltipColumns'
import { TruncatedCell } from '../../components/ag-grid/TruncatedCell'
import {
  createGridDateFilterParams,
  createGridTextFilterParams,
} from '../../components/ag-grid/GridFilterParams'
import type { EventsRow } from './EventsGridTypes'
import { EventsTypeFilter } from './EventsTypeFilter'
import { eventTypes } from './EventTypes'

type EventsColumnOptions = {
  t: TFunction
  formatDate: (date: Date) => string
  emptyValue: string
  isDeleting: boolean
  isUpdating: boolean
  pinnedEventIds: ReadonlySet<string>
  onDelete: (id: string) => void
  onTogglePin: (row: EventsRow) => void
}

function formatEventDate(
  value: string | null | undefined,
  formatDate: (date: Date) => string,
  emptyValue: string,
): string {
  if (!value) return emptyValue
  const date = parseDate(value.split('-').reverse().join('.'))
  return date ? formatDate(date) : value
}

function getEventRowNumber(id: string | undefined): number | null {
  if (!id) return null

  try {
    const match = atob(id).match(/^Event:(\d+)$/)
    return match ? Number(match[1]) : null
  } catch {
    return null
  }
}

export function formatEventTags(
  tags: ReadonlyArray<{ name: string }> | null | undefined,
  emptyValue: string,
): string {
  return tags?.map(({ name }) => name).join(', ') || emptyValue
}

export function createEventsColumnDefs({
  t,
  formatDate,
  emptyValue,
  isDeleting,
  isUpdating,
  pinnedEventIds,
  onDelete,
  onTogglePin,
}: EventsColumnOptions): ColDef<EventsRow>[] {
  const textFilterParams = createGridTextFilterParams(t, 'events')
  const dateFilterParams = createGridDateFilterParams('events')

  const columns: ColDef<EventsRow>[] = [
    {
      colId: 'delete',
      headerName: t('events.columns.actions'),
      minWidth: 100,
      initialWidth: 100,
      initialPinned: 'left',
      filter: false,
      sortable: false,
      cellRenderer: ({ data }: ICellRendererParams<EventsRow>) => {
        if (!data) return null
        const isPinned = pinnedEventIds.has(data.id)

        return (
          <Box
            display="grid"
            gridTemplateColumns="max-content max-content"
            alignItems="center"
            justifyContent="center"
            gap="1"
          >
            <TableTooltip content={t(isPinned ? 'events.pin.unpinRow' : 'events.pin.pinRow')}>
              <Button
                size="xs"
                variant="ghost"
                aria-label={t(isPinned ? 'events.pin.unpinRow' : 'events.pin.pinRow')}
                aria-pressed={isPinned}
                disabled={isUpdating}
                onClick={() => onTogglePin(data)}
              >
                {isPinned ? <LuPinOff aria-hidden /> : <LuPin aria-hidden />}
              </Button>
            </TableTooltip>
            <TableTooltip content={t('events.delete.action')}>
              <Button
                size="xs"
                variant="ghost"
                colorPalette="red"
                aria-label={t('events.delete.action')}
                disabled={isDeleting}
                onClick={() => onDelete(data.id)}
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
      headerName: t('events.columns.id'),
      initialWidth: 100,
      initialHide: true,
      initialPinned: 'left',
      valueGetter: (params) => getEventRowNumber(params.data?.id),
    },
    {
      field: 'name',
      headerName: t('events.columns.name'),
      flex: 1,
      filter: 'agTextColumnFilter',
      filterParams: textFilterParams,
      minWidth: 100,
      initialPinned: 'left',
      editable: !isUpdating,
      cellEditor: 'agTextCellEditor',
      cellEditorParams: { useFormatter: false },
      cellRenderer: TruncatedCell,
    },
    {
      field: 'startDate',
      headerName: t('events.columns.startDate'),
      filter: GridDateFilter,
      filterParams: dateFilterParams,
      valueFormatter: ({ value }) => formatEventDate(value, formatDate, emptyValue),
      editable: !isUpdating,
      cellEditor: DateCellEditor,
      cellEditorParams: { label: t('events.columns.startDate') },
      cellEditorPopup: true,
    },
    {
      field: 'endDate',
      headerName: t('events.columns.endDate'),
      filter: GridDateFilter,
      filterParams: dateFilterParams,
      valueFormatter: ({ value }) => formatEventDate(value, formatDate, emptyValue),
      editable: !isUpdating,
      cellEditor: DateCellEditor,
      cellEditorParams: { label: t('events.columns.endDate') },
      cellEditorPopup: true,
    },
    {
      field: 'type',
      headerName: t('events.columns.type'),
      filter: EventsTypeFilter,
      minWidth: 120,
      valueFormatter: ({ value }) => (value ? t(`events.types.${value}`) : emptyValue),
      editable: !isUpdating,
      cellEditor: 'agSelectCellEditor',
      cellEditorParams: {
        values: [...eventTypes],
        valueFormatter: ({ value }: { value: (typeof eventTypes)[number] }) =>
          t(`events.types.${value}`),
      },
    },
    {
      field: 'tags',
      headerName: t('events.columns.tags'),
      filter: 'agTextColumnFilter',
      filterParams: textFilterParams,
      sortable: false,
      minWidth: 160,
      valueFormatter: ({ value }) => formatEventTags(value, emptyValue),
      cellRenderer: TruncatedCell,
    },
    {
      field: 'description',
      headerName: t('events.columns.description'),
      filter: 'agTextColumnFilter',
      filterParams: textFilterParams,
      minWidth: 320,
      valueFormatter: ({ value }) => value || emptyValue,
      editable: !isUpdating,
      cellEditor: 'agLargeStringCellEditor',
      cellRenderer: TruncatedCell,
    },
  ]

  return withHeaderHints(columns, (columnId) =>
    t(`events.columnHints.${columnId === 'delete' ? 'actions' : columnId}`),
  )
}
