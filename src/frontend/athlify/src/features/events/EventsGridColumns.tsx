import { Box, Button } from '@chakra-ui/react'
import { DateCellEditor } from '../../components/ag-grid/PickerCellEditors'
import { GridDateFilter } from '../../components/ag-grid/GridDateFilter'
import type { ColDef, ICellRendererParams } from 'ag-grid-community'
import type { TFunction } from 'i18next'
import { LuBike, LuPackage, LuPin, LuPinOff, LuTrash2 } from 'react-icons/lu'
import { parseDate } from '../../lib/dates'
import { EquipmentPreviewCard } from '../garage/EquipmentPreviewCard'
import { equipmentOptionLabel } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import { TableTooltip } from '../../components/ag-grid/TableTooltip'
import { withHeaderHints } from '../../components/ag-grid/tooltipColumns'
import { TruncatedCell, TruncatedText } from '../../components/ag-grid/TruncatedCell'
import {
  MultiEntityPickerCellEditor,
  SingleEntityPickerCellEditor,
} from '../../components/ag-grid/entity-picker/EntityPickerCellEditors'
import { chipCellStyle } from '../../components/ag-grid/chipCellStyle'
import { TagChips } from '../../components/TagChips'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import {
  createdTagVisual,
  createdTypeVisual,
  selectionOptions,
  tagOption,
  typeOption,
} from '../activities/activityPickerOptions'
import {
  createGridDateFilterParams,
  createGridTextFilterParams,
} from '../../components/ag-grid/GridFilterParams'
import type { EventsRow } from './EventsGridTypes'
import type { EventEquipmentRecord } from './eventEquipment'
import { EventsTypeFilter } from './EventsTypeFilter'

export type EventTypeRecord = NonNullable<EventsRow['type']>

export type EventTagRecord = EventsRow['tags'][number] & { color?: string | null }

const FALLBACK_VISIBLE_TAGS = 2

const entityPickerColumn = {
  cellEditorPopup: true,
  cellEditorPopupPosition: 'under',
  singleClickEdit: true,
} as const

type EventsColumnOptions = {
  t: TFunction
  formatDate: (date: Date) => string
  emptyValue: string
  isDeleting: boolean
  isUpdating: boolean
  pinnedEventIds: ReadonlySet<string>
  onDelete: (row: EventsRow) => void
  onTogglePin: (row: EventsRow) => void
  types: readonly EventTypeRecord[]
  onCreateType: (name: string, onCreated: (id: string) => void) => void
  isCreatingType: boolean
  tags: readonly EventTagRecord[]
  equipment: readonly EventEquipmentRecord[]
  onCreateTag: (name: string, onCreated: (id: string) => void) => void
  isCreatingTag: boolean
}

export function formatEventDate(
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

export function createEventsColumnDefs({
  t,
  formatDate,
  emptyValue,
  isDeleting,
  isUpdating,
  pinnedEventIds,
  onDelete,
  onTogglePin,
  types,
  onCreateType,
  isCreatingType,
  tags,
  equipment,
  onCreateTag,
  isCreatingTag,
}: EventsColumnOptions): ColDef<EventsRow>[] {
  const textFilterParams = createGridTextFilterParams(t, 'events')
  const dateFilterParams = createGridDateFilterParams('events')
  const todayKey = localDateKey(new Date())
  const equipmentName = (item: EventEquipmentRecord) => equipmentOptionLabel(item, todayKey, t)
  const equipmentPickerOption = (item: EventEquipmentRecord) => ({
    label: equipmentName(item),
    visual: item.__typename === 'Gadget' ? <LuPackage aria-hidden /> : <LuBike aria-hidden />,
  })
  const typeOptions = types.map(({ id, name }) => ({ id, label: name }))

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
        const named = {
          name: data.name,
          date: formatEventDate(data.startDate, formatDate, emptyValue),
        }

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
                aria-label={t(isPinned ? 'events.pin.unpinNamed' : 'events.pin.pinNamed', named)}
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
                aria-label={t('events.delete.named', named)}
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
      colId: 'type',
      headerName: t('events.columns.type'),
      filter: EventsTypeFilter,
      filterParams: { options: typeOptions },
      minWidth: 120,
      editable: !isUpdating,
      valueGetter: ({ data }) => data?.type?.id ?? '',
      valueSetter: ({ data, newValue }) => {
        if (!data) return false
        const type = types.find((option) => option.id === newValue) ?? null
        if ((data.type?.id ?? '') === (type?.id ?? '')) return false
        Object.assign(data, { type })
        return true
      },
      ...entityPickerColumn,
      cellEditor: SingleEntityPickerCellEditor,
      cellEditorParams: ({ data }: { data?: EventsRow }) => ({
        options: selectionOptions(types, data?.type ? [data.type] : [], typeOption),
        label: t('events.columns.type'),
        onCreate: onCreateType,
        isCreating: isCreatingType,
        createdVisual: createdTypeVisual,
        footer: <ManageTagsAndTypesLink />,
      }),
      cellRenderer: ({ data }: ICellRendererParams<EventsRow>) => data?.type?.name ?? emptyValue,
    },
    {
      colId: 'tags',
      headerName: t('events.columns.tags'),
      filter: 'agTextColumnFilter',
      filterParams: textFilterParams,
      sortable: false,
      minWidth: 160,
      editable: !isUpdating,
      valueGetter: ({ data }) => data?.tags.map(({ id }) => id) ?? [],
      valueSetter: ({ data, newValue }) => {
        if (!data || !Array.isArray(newValue)) return false
        const records = new Map<string, EventTagRecord>(
          [...data.tags, ...tags].map((tag) => [tag.id, tag]),
        )
        const ids = newValue.filter((id): id is string => typeof id === 'string')
        if (JSON.stringify(data.tags.map(({ id }) => id)) === JSON.stringify(ids)) return false
        Object.assign(data, {
          tags: ids.flatMap((id) => {
            const tag = records.get(id)
            return tag ? [tag] : []
          }),
        })
        return true
      },
      ...entityPickerColumn,
      cellEditor: MultiEntityPickerCellEditor,
      cellEditorParams: ({ data }: { data?: EventsRow }) => ({
        options: selectionOptions<EventTagRecord>(tags, data?.tags ?? [], tagOption),
        label: t('events.columns.tags'),
        onCreate: onCreateTag,
        isCreating: isCreatingTag,
        createdVisual: createdTagVisual,
        footer: <ManageTagsAndTypesLink />,
      }),
      cellStyle: chipCellStyle,
      cellRenderer: ({ data }: ICellRendererParams<EventsRow>) =>
        data && data.tags.length > 0 ? (
          <TagChips tags={data.tags} limit={FALLBACK_VISIBLE_TAGS} />
        ) : (
          emptyValue
        ),
    },
    {
      colId: 'equipment',
      headerName: t('events.columns.equipment'),
      sortable: false,
      minWidth: 160,
      editable: !isUpdating,
      valueGetter: ({ data }) => data?.equipment?.id ?? '',
      valueSetter: ({ data, newValue }) => {
        if (!data) return false
        const record = equipment.find((option) => option.id === newValue) ?? null
        if ((data.equipment?.id ?? '') === (record?.id ?? '')) return false
        Object.assign(data, { equipment: record })
        return true
      },
      ...entityPickerColumn,
      cellEditor: SingleEntityPickerCellEditor,
      cellEditorParams: ({ data }: { data?: EventsRow }) => ({
        options: selectionOptions<EventEquipmentRecord>(
          equipment,
          data?.equipment ? [data.equipment] : [],
          equipmentPickerOption,
        ),
        label: t('events.columns.equipment'),
      }),
      cellRenderer: ({ data }: ICellRendererParams<EventsRow>) =>
        data?.equipment ? (
          <TruncatedText text={equipmentName(data.equipment)}>
            <EquipmentPreviewCard
              equipmentId={data.equipment.id}
              kind={data.equipment.__typename === 'Gadget' ? 'gadget' : 'bike'}
              label={equipmentName(data.equipment)}
            />
          </TruncatedText>
        ) : (
          <TruncatedText text={emptyValue} />
        ),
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
