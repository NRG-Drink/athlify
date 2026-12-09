import { Box, Button, Checkbox } from '@chakra-ui/react'
import { GridDateFilter } from '../../components/ag-grid/GridDateFilter'
import type { ColDef, ICellRendererParams, ValueGetterParams } from 'ag-grid-community'
import type { TFunction } from 'i18next'
import { useMemo } from 'react'
import { LuLink, LuPackage, LuPin, LuPinOff, LuShapes, LuTrash2 } from 'react-icons/lu'
import {
  createGridDateFilterParams,
  createGridNumberFilterParams,
  createGridTextFilterParams,
} from '../../components/ag-grid/GridFilterParams'
import { TagChips } from '../../components/TagChips'
import { equipmentLabel } from '../../lib/equipment'
import { TableTooltip } from '../../components/ag-grid/TableTooltip'
import { withHeaderHints } from '../../components/ag-grid/tooltipColumns'
import { TruncatedText } from '../../components/ag-grid/TruncatedCell'
import {
  MultiEntityPickerCellEditor,
  SingleEntityPickerCellEditor,
} from '../../components/ag-grid/entity-picker/EntityPickerCellEditors'
import type { PickerOption } from '../../components/ag-grid/entity-picker/pickerRows'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import { TagDot } from '../../components/TagDot'
import { BikeThumbnail } from '../garage/BikeThumbnail'
import { DateTimeCellEditor } from '../../components/ag-grid/PickerCellEditors'
import { ActivityDurationCellEditor } from './ActivityPickerCellEditors'
import { moods, winds, type FilterOption } from './activityFilters'
import type { Formatter } from '../../i18n/useFormat'
import {
  effortLevel,
  enumLabel,
  enumOptions,
  formatDuration,
  formatHeartRate,
  formatOptionalNumber,
  moodEmojiOf,
  windEmojiOf,
} from './activityFormatting'
import { parseDuration } from './activityInput'
import { ActivityGridChecklistFilter } from './ActivityGridChecklistFilter'
import { ScaleCellEditor } from '../../components/ag-grid/ScaleCellEditor'
import { ScaleChip } from '../../components/ag-grid/ScaleChip'
import type { ActivityRow } from './ActivitiesGridTypes'

type ActivitiesChecklistFilterParams = {
  type: { options: FilterOption[]; label: string }
  bike: { options: FilterOption[]; label: string; hasMore: boolean; searchable: boolean }
  tags: { options: FilterOption[]; label: string; hasMore: boolean; searchable: boolean }
  gadgets: { options: FilterOption[]; label: string; hasMore: boolean; searchable: boolean }
  wind: { options: FilterOption[]; label: string }
  mood: { options: FilterOption[]; label: string }
  merge: { options: FilterOption[]; label: string }
}

export type BikeRecord = NonNullable<ActivityRow['bike']> & { uid: string; hasPhoto: boolean }

type ActivitiesGridColumnOptions = {
  t: TFunction
  format: Formatter
  showMd: boolean
  showLg: boolean
  show2xl: boolean
  isUpdating: boolean
  types: readonly FilterOption[]
  typeRecords: readonly NonNullable<ActivityRow['type']>[]
  onCreateType: (name: string, onCreated: (id: string) => void) => void
  isCreatingType: boolean
  bikes: readonly FilterOption[]
  bikeRecords: readonly BikeRecord[]
  gadgets: readonly FilterOption[]
  gadgetRecords: readonly ActivityRow['gadgets'][number][]
  tags: readonly FilterOption[]
  tagRecords: readonly ActivityRow['tags'][number][]
  onCreateTag: (name: string, onCreated: (id: string) => void) => void
  isCreatingTag: boolean
  hasMoreBikes: boolean
  hasMoreGadgets: boolean
  hasMoreTags: boolean
  pinnedActivityIds: ReadonlySet<string>
  onTogglePin: (row: ActivityRow) => void
  onDelete: (row: ActivityRow) => void
  onOpenMerge: (mergedId: string) => void
  selectedActivityIds: ReadonlySet<string>
  onToggleSelected: (row: ActivityRow) => void
}

const VISIBLE_TAGS = 2

const gadgetNames = (row: ActivityRow) => row.gadgets.map(equipmentLabel).join(', ')
function selectionOptions<T extends { id: string }>(
  records: readonly T[],
  current: readonly T[],
  optionFor: (record: T) => Omit<PickerOption, 'id'>,
): PickerOption[] {
  const loaded = new Set(records.map(({ id }) => id))
  const options = [...records, ...current.filter(({ id }) => !loaded.has(id))]
  return options.map((record) => ({ id: record.id, ...optionFor(record) }))
}

const entityPickerColumn = {
  cellEditorPopup: true,
  cellEditorPopupPosition: 'under',
  singleClickEdit: true,
} as const

const typeOption = ({ name }: { name: string }) => ({
  label: name,
  visual: <LuShapes aria-hidden />,
})

const bikeOption = (bike: NonNullable<ActivityRow['bike']> & Partial<BikeRecord>) => ({
  label: equipmentLabel(bike),
  visual: <BikeThumbnail uid={bike.uid} hasPhoto={bike.hasPhoto ?? false} />,
})

const gadgetOption = (gadget: ActivityRow['gadgets'][number]) => ({
  label: equipmentLabel(gadget),
  visual: <LuPackage aria-hidden />,
})

const tagOption = ({ id, name, color }: ActivityRow['tags'][number]) => ({
  label: name,
  visual: <TagDot id={id} color={color} />,
})

const effortPalettes = ['green', 'yellow', 'orange', 'red'] as const
const moodPalettes = ['red', 'orange', 'gray', 'teal', 'green'] as const
const windPalettes = ['gray', 'cyan', 'blue', 'purple', 'red'] as const

/** The effort as a chip with the emoji and the name of its group; the group is also the tooltip. */
function effortCell(t: TFunction, effort: number | null | undefined) {
  const level = effortLevel(t, effort)
  if (!level || effort == null) return '—'
  return (
    <ScaleChip
      value={effort}
      label={level.label}
      emoji={level.emoji}
      colorPalette={effortPalettes[level.index]}
    />
  )
}

/** A mood or wind as a chip with its emoji and number; the word is the tooltip. */
function scaleCell(
  t: TFunction,
  group: 'moods' | 'winds',
  value: number | null | undefined,
  emojiOf: (value: number | null | undefined) => string | undefined,
  palettes: readonly string[],
) {
  if (value == null) return '—'
  return (
    <ScaleChip
      value={value}
      label={enumLabel(t, group, value)}
      emoji={emojiOf(value)}
      colorPalette={palettes[value - 1]}
    />
  )
}

/** A mood or wind as the text the select editors choose between; empty for none. */
const scaleText = (value: number | string | null | undefined) => (value == null ? '' : String(value))

/** Shows the full text in a tooltip once the cell clips it. */
const truncated = (text: string) => (text ? <TruncatedText text={text} /> : '—')

/** The hint of a column, which is stored under another key for some columns. */
const hintKeyOf: Record<string, string> = { time: 'duration', averageSpeed: 'speed' }

const numericCellStyle = { textAlign: 'right', fontVariantNumeric: 'tabular-nums' } as const

export function useActivitiesGridColumns({
  t,
  format,
  showMd,
  showLg,
  show2xl,
  isUpdating,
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
  pinnedActivityIds,
  onTogglePin,
  onDelete,
  onOpenMerge,
  selectedActivityIds,
  onToggleSelected,
}: ActivitiesGridColumnOptions): ColDef<ActivityRow>[] {
  const filterOptions = useMemo(
    () => ({
      type: [...types],
      bike: [...bikes],
      tags: [...tags],
      gadgets: [...gadgets],
      wind: enumOptions(t, 'winds', winds),
      mood: enumOptions(t, 'moods', moods),
      merge: [
        { id: 'MERGED', label: t('activities.merge.filter.merged') },
        { id: 'PLAIN', label: t('activities.merge.filter.plain') },
      ],
    }),
    [gadgets, t, tags, bikes, types],
  )
  const textFilterParams = useMemo(() => createGridTextFilterParams(t, 'activities'), [t])
  const dateFilterParams = useMemo(() => createGridDateFilterParams('activities'), [])
  const numberFilterParams = useMemo(() => createGridNumberFilterParams(t, 'activities'), [t])
  const durationFilterParams = useMemo(
    () => ({
      ...numberFilterParams,
      numberParser: (text: string | null) => (text === null ? null : parseDuration(text)),
      numberFormatter: (value: number | null) => (value === null ? null : formatDuration(value)),
    }),
    [numberFilterParams],
  )
  const checklistFilterParams = useMemo<ActivitiesChecklistFilterParams>(
    () => ({
      type: {
        options: filterOptions.type,
        label: t('activities.filters.type'),
      },
      bike: {
        options: filterOptions.bike,
        label: t('activities.filters.bike'),
        hasMore: hasMoreBikes,
        searchable: true,
      },
      tags: {
        options: filterOptions.tags,
        label: t('activities.filters.tag'),
        hasMore: hasMoreTags,
        searchable: true,
      },
      gadgets: {
        options: filterOptions.gadgets,
        label: t('activities.columnHints.gadgets'),
        hasMore: hasMoreGadgets,
        searchable: true,
      },
      wind: {
        options: filterOptions.wind,
        label: t('activities.filters.wind'),
      },
      mood: {
        options: filterOptions.mood,
        label: t('activities.columns.mood'),
      },
      merge: {
        options: filterOptions.merge,
        label: t('activities.columns.merge'),
      },
    }),
    [filterOptions, hasMoreGadgets, hasMoreTags, hasMoreBikes, t],
  )
  const columnDefs = useMemo<ColDef<ActivityRow>[]>(() => {
    const columns: ColDef<ActivityRow>[] = [
      {
        colId: 'actions',
        headerName: t('activities.row.actionsColumn'),
        initialWidth: 88,
        minWidth: 88,
        maxWidth: 88,
        initialPinned: 'left',
        sortable: false,
        filter: false,
        suppressHeaderMenuButton: true,
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) => {
          if (!data) return null
          const pinned = pinnedActivityIds.has(data.id)

          return (
            <Box
              display="grid"
              gridAutoFlow="column"
              gridAutoColumns="max-content"
              alignItems="center"
              justifyContent="center"
              gap="1"
            >
              <TableTooltip content={t(pinned ? 'activities.pin.unpin' : 'activities.pin.action')}>
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={t(pinned ? 'activities.pin.unpin' : 'activities.pin.action')}
                  aria-pressed={pinned}
                  onClick={() => onTogglePin(data)}
                >
                  {pinned ? <LuPinOff aria-hidden /> : <LuPin aria-hidden />}
                </Button>
              </TableTooltip>
              <TableTooltip content={t('activities.delete.action')}>
                <Button
                  size="xs"
                  variant="ghost"
                  colorPalette="red"
                  aria-label={t('activities.delete.action')}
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
        colId: 'merge',
        headerName: t('activities.columns.merge'),
        initialWidth: 120,
        minWidth: 120,
        initialPinned: 'left',
        sortable: false,
        filter: ActivityGridChecklistFilter,
        filterParams: checklistFilterParams.merge,
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) => {
          if (!data) return null
          const label = t('activities.merge.select', { date: format.dateTime(data.date) })
          return (
            <Box display="flex" alignItems="center" height="100%" gap="1">
              <Checkbox.Root
                size="sm"
                checked={selectedActivityIds.has(data.id)}
                onCheckedChange={() => onToggleSelected(data)}
              >
                <Checkbox.HiddenInput aria-label={label} title={label} />
                <Checkbox.Control />
              </Checkbox.Root>
              {data.source === 'MERGED' ? (
                <TableTooltip content={t('activities.merge.openOriginals')}>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={t('activities.merge.openOriginals')}
                    onClick={() => onOpenMerge(data.id)}
                  >
                    <LuLink aria-hidden />
                  </Button>
                </TableTooltip>
              ) : (
                <Box boxSize="6" aria-hidden />
              )}
            </Box>
          )
        },
      },
      {
        colId: 'date',
        field: 'date',
        headerName: t('activities.columns.date'),
        initialWidth: 185,
        minWidth: 170,
        initialPinned: 'left',
        sortable: true,
        filter: GridDateFilter,
        filterParams: dateFilterParams,
        editable: !isUpdating,
        cellEditor: DateTimeCellEditor,
        cellEditorParams: { label: t('activities.columns.date') },
        cellEditorPopup: true,
        valueFormatter: ({ value }) => {
          if (typeof value !== 'string') return ''
          const date = new Date(value)
          return Number.isNaN(date.getTime()) ? value : format.dateTime(value)
        },
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data ? <time dateTime={data.date}>{format.dateTime(data.date)}</time> : null,
      },
      {
        colId: 'name',
        field: 'name',
        headerName: t('activities.columns.name'),
        initialWidth: 200,
        minWidth: 150,
        sortable: false,
        filter: 'agTextColumnFilter',
        filterParams: textFilterParams,
        editable: !isUpdating,
        cellEditor: 'agTextCellEditor',
        cellEditorParams: { maxLength: 150 },
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data ? truncated(data.name ?? '') : null,
      },
      {
        colId: 'type',
        headerName: t('activities.columns.type'),
        initialWidth: 130,
        minWidth: 120,
        sortable: false,
        editable: !isUpdating,
        filter: ActivityGridChecklistFilter,
        filterParams: checklistFilterParams.type,
        valueGetter: ({ data }) => data?.type?.id ?? '',
        valueSetter: ({ data, newValue }) => {
          if (!data) return false
          const type =
            typeof newValue === 'string'
              ? (typeRecords.find((option) => option.id === newValue) ?? null)
              : null
          if ((data.type?.id ?? '') === (type?.id ?? '')) return false
          Object.assign(data, { type })
          return true
        },
        ...entityPickerColumn,
        cellEditor: SingleEntityPickerCellEditor,
        cellEditorParams: ({ data }: { data?: ActivityRow }) => ({
          options: selectionOptions(typeRecords, data?.type ? [data.type] : [], typeOption),
          label: t('activities.columns.type'),
          onCreate: onCreateType,
          isCreating: isCreatingType,
          createdVisual: () => <LuShapes aria-hidden />,
          footer: <ManageTagsAndTypesLink />,
        }),
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data?.type ? <TruncatedText text={data.type.name} /> : '—',
      },
      {
        colId: 'description',
        field: 'description',
        headerName: t('activities.columns.description'),
        initialWidth: 240,
        minWidth: 190,
        initialHide: !showMd,
        sortable: false,
        filter: 'agTextColumnFilter',
        filterParams: textFilterParams,
        editable: !isUpdating,
        cellEditor: 'agLargeStringCellEditor',
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data ? truncated(data.description ?? '') : null,
      },
      {
        colId: 'time',
        field: 'time',
        headerName: `${t('activities.columns.duration')} (${t('activities.units.duration')})`,
        initialWidth: 130,
        minWidth: 120,
        sortable: true,
        filter: 'agNumberColumnFilter',
        filterParams: durationFilterParams,
        editable: !isUpdating,
        cellEditor: ActivityDurationCellEditor,
        cellEditorParams: { label: t('activities.columns.duration') },
        cellEditorPopup: true,
        valueFormatter: ({ value }) => (typeof value === 'number' ? formatDuration(value) : '—'),
        cellStyle: numericCellStyle,
      },
      {
        colId: 'elapsedTime',
        field: 'elapsedTime',
        headerName: `${t('activities.columns.elapsedTime')} (${t('activities.units.duration')})`,
        initialWidth: 150,
        minWidth: 140,
        initialHide: true,
        sortable: false,
        filter: false,
        editable: !isUpdating,
        cellEditor: ActivityDurationCellEditor,
        cellEditorParams: { label: t('activities.columns.elapsedTime') },
        cellEditorPopup: true,
        cellRenderer: ({ value }: ICellRendererParams<ActivityRow, number | string | null>) =>
          typeof value === 'number' ? (
            formatDuration(value)
          ) : (
            <span role="img" aria-label={t('activities.notRecorded')}>
              —
            </span>
          ),
        cellStyle: numericCellStyle,
      },
      {
        colId: 'distance',
        field: 'distance',
        headerName: `${t('activities.columns.distance')} (${t('activities.units.distance')})`,
        initialWidth: 125,
        minWidth: 115,
        sortable: true,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        editable: !isUpdating,
        cellEditor: 'agTextCellEditor',
        cellEditorParams: { useFormatter: true },
        valueFormatter: ({ value }) =>
          typeof value === 'number' ? formatOptionalNumber(format, value, 1) : '—',
        cellStyle: numericCellStyle,
      },
      {
        colId: 'bike',
        headerName: t('activities.columns.bike'),
        initialWidth: 160,
        minWidth: 140,
        initialHide: !showMd,
        sortable: false,
        filter: ActivityGridChecklistFilter,
        filterParams: checklistFilterParams.bike,
        editable: !isUpdating,
        valueGetter: ({ data }) => data?.bike?.id ?? '',
        valueSetter: ({ data, newValue }) => {
          if (!data) return false
          const known = data.bike ? [...bikeRecords, data.bike] : bikeRecords
          const bike =
            typeof newValue === 'string'
              ? (known.find((option) => option.id === newValue) ?? null)
              : null
          if ((data.bike?.id ?? '') === (bike?.id ?? '')) return false
          Object.assign(data, { bike })
          return true
        },
        ...entityPickerColumn,
        cellEditor: SingleEntityPickerCellEditor,
        cellEditorParams: ({ data }: { data?: ActivityRow }) => ({
          options: selectionOptions(bikeRecords, data?.bike ? [data.bike] : [], bikeOption),
          label: t('activities.columns.bike'),
          hasMore: hasMoreBikes,
        }),
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data?.bike ? <TruncatedText text={equipmentLabel(data.bike)} /> : '—',
      },
      {
        colId: 'elevationGain',
        field: 'elevationGain',
        headerName: `${t('activities.columns.elevationGain')} (${t('activities.units.elevation')})`,
        initialWidth: 145,
        minWidth: 130,
        initialHide: !showLg,
        sortable: true,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        editable: !isUpdating,
        cellEditor: 'agTextCellEditor',
        cellEditorParams: { useFormatter: true },
        valueFormatter: ({ value }) =>
          typeof value === 'number' ? formatOptionalNumber(format, value, 0) : '—',
        cellStyle: numericCellStyle,
      },
      {
        colId: 'averageSpeed',
        field: 'averageSpeed',
        headerName: `${t('activities.columns.speed')} (${t('activities.units.speed')})`,
        initialWidth: 155,
        minWidth: 140,
        initialHide: !showLg,
        sortable: true,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        valueFormatter: ({ value }) =>
          typeof value === 'number' ? formatOptionalNumber(format, value, 1) : '—',
        cellStyle: numericCellStyle,
      },
      {
        colId: 'tss',
        field: 'tss',
        headerName: t('activities.columns.tss'),
        initialWidth: 100,
        minWidth: 90,
        initialHide: !showLg,
        sortable: true,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        editable: !isUpdating,
        cellEditor: 'agTextCellEditor',
        valueFormatter: ({ value }) => (typeof value === 'number' ? format.number(value, 0) : '—'),
        cellStyle: numericCellStyle,
      },
      {
        colId: 'heartRate',
        headerName: `${t('activities.columns.heartRate')} (${t('activities.units.heartRate')})`,
        initialWidth: 150,
        minWidth: 140,
        initialHide: !show2xl,
        valueGetter: ({ data }: ValueGetterParams<ActivityRow>) => data?.heartRateAverage,
        valueSetter: ({ data, newValue }) => {
          if (!data) return false
          const nextValue = newValue === '' || newValue == null ? null : Number(newValue)
          if (data.heartRateAverage === nextValue) return false
          Object.assign(data, { heartRateAverage: nextValue })
          return true
        },
        sortable: true,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        editable: !isUpdating,
        cellEditor: 'agTextCellEditor',
        cellEditorParams: { useFormatter: true },
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) => {
          if (!data) return null
          const { text, title } = formatHeartRate(
            data.heartRateAverage,
            data.heartRateMin,
            data.heartRateMax,
          )
          return title ? <span title={title}>{text}</span> : text
        },
        cellStyle: numericCellStyle,
      },
      {
        colId: 'heartRateMin',
        field: 'heartRateMin',
        headerName: `${t('activities.columns.heartRateMin')} (${t('activities.units.heartRate')})`,
        initialWidth: 140,
        minWidth: 130,
        initialHide: true,
        sortable: false,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        editable: !isUpdating,
        cellEditor: 'agTextCellEditor',
        valueFormatter: ({ value }) => (typeof value === 'number' ? format.number(value, 0) : '—'),
        cellStyle: numericCellStyle,
      },
      {
        colId: 'heartRateMax',
        field: 'heartRateMax',
        headerName: `${t('activities.columns.heartRateMax')} (${t('activities.units.heartRate')})`,
        initialWidth: 140,
        minWidth: 130,
        initialHide: true,
        sortable: false,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        editable: !isUpdating,
        cellEditor: 'agTextCellEditor',
        valueFormatter: ({ value }) => (typeof value === 'number' ? format.number(value, 0) : '—'),
        cellStyle: numericCellStyle,
      },
      {
        colId: 'effort',
        field: 'effort',
        headerName: `${t('activities.columns.effort')} (${t('activities.units.effort')})`,
        initialWidth: 145,
        minWidth: 130,
        initialHide: !show2xl,
        sortable: true,
        filter: 'agNumberColumnFilter',
        filterParams: numberFilterParams,
        editable: !isUpdating,
        cellEditor: ScaleCellEditor,
        cellEditorParams: {
          label: t('activities.columns.effort'),
          min: 1,
          max: 10,
          describe: (value: number) => effortLevel(t, value)?.label ?? '',
          emojiOf: (value: number) => effortLevel(t, value)?.emoji,
          emptyText: t('activities.notSet'),
        },
        cellEditorPopup: true,
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data ? effortCell(t, data.effort) : null,
        cellStyle: numericCellStyle,
      },
      {
        colId: 'mood',
        field: 'mood',
        headerName: t('activities.columns.mood'),
        initialWidth: 110,
        minWidth: 100,
        initialHide: !show2xl,
        sortable: false,
        editable: !isUpdating,
        filter: ActivityGridChecklistFilter,
        filterParams: checklistFilterParams.mood,
        valueGetter: ({ data }) => scaleText(data?.mood),
        cellEditor: ScaleCellEditor,
        cellEditorParams: {
          label: t('activities.columns.mood'),
          min: 1,
          max: 5,
          describe: (value: number) => enumLabel(t, 'moods', value),
          emojiOf: (value: number) => moodEmojiOf(value),
          emptyText: t('activities.notSet'),
        },
        cellEditorPopup: true,
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data ? scaleCell(t, 'moods', data.mood, moodEmojiOf, moodPalettes) : null,
      },
      {
        colId: 'wind',
        field: 'wind',
        headerName: t('activities.columns.wind'),
        initialWidth: 110,
        minWidth: 100,
        initialHide: !show2xl,
        sortable: false,
        editable: !isUpdating,
        filter: ActivityGridChecklistFilter,
        filterParams: checklistFilterParams.wind,
        valueGetter: ({ data }) => scaleText(data?.wind),
        cellEditor: ScaleCellEditor,
        cellEditorParams: {
          label: t('activities.columns.wind'),
          min: 1,
          max: 5,
          describe: (value: number) => enumLabel(t, 'winds', value),
          emojiOf: (value: number) => windEmojiOf(value),
          emptyText: t('activities.notSet'),
        },
        cellEditorPopup: true,
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data ? scaleCell(t, 'winds', data.wind, windEmojiOf, windPalettes) : null,
      },
      {
        colId: 'gadgets',
        headerName: t('activities.columns.gadgets'),
        initialWidth: 170,
        minWidth: 140,
        initialHide: !show2xl,
        sortable: false,
        filter: ActivityGridChecklistFilter,
        filterParams: checklistFilterParams.gadgets,
        editable: !isUpdating,
        valueGetter: ({ data }) => data?.gadgets.map(({ id }) => id) ?? [],
        valueSetter: ({ data, newValue }) => {
          if (!data || !Array.isArray(newValue)) return false
          const records = new Map(
            [...gadgetRecords, ...data.gadgets].map((gadget) => [gadget.id, gadget]),
          )
          const ids = newValue.filter((id): id is string => typeof id === 'string')
          const next = ids.flatMap((id) => {
            const gadget = records.get(id)
            return gadget ? [gadget] : []
          })
          if (JSON.stringify(data.gadgets.map(({ id }) => id)) === JSON.stringify(ids)) return false
          Object.assign(data, { gadgets: next })
          return true
        },
        ...entityPickerColumn,
        cellEditor: MultiEntityPickerCellEditor,
        cellEditorParams: ({ data }: { data?: ActivityRow }) => ({
          options: selectionOptions(gadgetRecords, data?.gadgets ?? [], gadgetOption),
          label: t('activities.columns.gadgets'),
          hasMore: hasMoreGadgets,
        }),
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) =>
          data ? truncated(gadgetNames(data)) : null,
      },
      {
        colId: 'tags',
        headerName: t('activities.columns.tags'),
        initialWidth: 170,
        minWidth: 140,
        initialHide: !show2xl,
        valueGetter: ({ data }) => data?.tags.map(({ id }) => id) ?? [],
        sortable: false,
        filter: ActivityGridChecklistFilter,
        filterParams: checklistFilterParams.tags,
        editable: !isUpdating,
        valueSetter: ({ data, newValue }) => {
          if (!data || !Array.isArray(newValue)) return false
          const records = new Map([...tagRecords, ...data.tags].map((tag) => [tag.id, tag]))
          const ids = newValue.filter((id): id is string => typeof id === 'string')
          const next = ids.flatMap((id) => {
            const tag = records.get(id)
            return tag ? [tag] : []
          })
          if (JSON.stringify(data.tags.map(({ id }) => id)) === JSON.stringify(ids)) return false
          Object.assign(data, { tags: next })
          return true
        },
        ...entityPickerColumn,
        cellEditor: MultiEntityPickerCellEditor,
        cellEditorParams: ({ data }: { data?: ActivityRow }) => ({
          options: selectionOptions(tagRecords, data?.tags ?? [], tagOption),
          label: t('activities.columns.tags'),
          hasMore: hasMoreTags,
          onCreate: onCreateTag,
          isCreating: isCreatingTag,
          createdVisual: (id: string) => <TagDot id={id} />,
          footer: <ManageTagsAndTypesLink />,
        }),
        cellRenderer: ({ data }: ICellRendererParams<ActivityRow>) => {
          if (!data) return null
          return data.tags.length > 0 ? <TagChips tags={data.tags} limit={VISIBLE_TAGS} /> : '—'
        },
      },
    ]
    return withHeaderHints(columns, (columnId) =>
      t(`activities.columnHints.${hintKeyOf[columnId] ?? columnId}`),
    )
  }, [
    checklistFilterParams,
    dateFilterParams,
    durationFilterParams,
    format,
    gadgetRecords,
    isUpdating,
    numberFilterParams,
    onDelete,
    onOpenMerge,
    onToggleSelected,
    onTogglePin,
    selectedActivityIds,
    pinnedActivityIds,
    show2xl,
    showLg,
    showMd,
    textFilterParams,
    t,
    tagRecords,
    onCreateTag,
    isCreatingTag,
    bikeRecords,
    typeRecords,
    onCreateType,
    isCreatingType,
    hasMoreBikes,
    hasMoreGadgets,
    hasMoreTags,
  ])
  return columnDefs
}
