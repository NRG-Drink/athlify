import { render, waitFor } from '@testing-library/react'
import type { ColDef, GridApi } from 'ag-grid-community'
import { useTranslation } from 'react-i18next'
import { beforeEach, describe, expect, it } from 'vitest'
import { AgGridTable } from '../../components/ag-grid/AgGridTable'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { createBodyStatsColumnDefs } from '../../features/body-stats/BodyStatsGridColumns'
import { createEventsColumnDefs } from '../../features/events/EventsGridColumns'
import { useActivitiesGridColumns } from '../../features/activities/ActivitiesGridColumns'
import { useFormat } from '../../i18n/useFormat'
import { mockGridViewport } from '../utils/gridViewport'

beforeEach(() => mockGridViewport())

type Version = { version: number }

/** A new set per version, as in the pages when a row is pinned. */
const pinnedIds = (version: number) => new Set([`row-${version}`])

function BodyStatsGridProbe({ version, onApi }: Version & ProbeProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const columnDefs = createBodyStatsColumnDefs({
    t,
    format,
    emptyValue: '-',
    isDeleting: false,
    isUpdating: false,
    pinnedBodyStatsIds: pinnedIds(version),
    grouping: 'day',
    bucketLabel: () => '',
    onDelete: () => {},
    onTogglePin: () => {},
  })
  return <ProbeGrid columnDefs={columnDefs} onApi={onApi} />
}

function EventsGridProbe({ version, onApi }: Version & ProbeProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const columnDefs = createEventsColumnDefs({
    t,
    formatDate: format.date,
    emptyValue: '-',
    isDeleting: false,
    isUpdating: false,
    pinnedEventIds: pinnedIds(version),
    onDelete: () => {},
    onTogglePin: () => {},
    types: [],
    onCreateType: () => {},
    isCreatingType: false,
    tags: [],
    equipment: [],
    onCreateTag: () => {},
    isCreatingTag: false,
  })
  return <ProbeGrid columnDefs={columnDefs} onApi={onApi} />
}

function ActivitiesGridProbe({ version, onApi }: Version & ProbeProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const columnDefs = useActivitiesGridColumns({
    t,
    format,
    showMd: true,
    showLg: true,
    show2xl: true,
    isUpdating: false,
    types: [],
    typeRecords: [],
    onCreateType: () => {},
    isCreatingType: false,
    bikes: [],
    bikeRecords: [],
    gadgets: [],
    gadgetRecords: [],
    tags: [],
    tagRecords: [],
    onCreateTag: () => {},
    isCreatingTag: false,
    hasMoreBikes: false,
    hasMoreGadgets: false,
    hasMoreTags: false,
    pinnedActivityIds: pinnedIds(version),
    onTogglePin: () => {},
    onDelete: () => {},
    onOpenMerge: () => {},
    selectedActivityIds: new Set<string>(),
    onToggleSelected: () => {},
  })
  return <ProbeGrid columnDefs={columnDefs} onApi={onApi} />
}

type ProbeProps = { onApi: (api: GridApi) => void }

function ProbeGrid<TRow>({ columnDefs, onApi }: ProbeProps & { columnDefs: ColDef<TRow>[] }) {
  return (
    <AgGridTable<TRow>
      ariaLabel="Probe"
      height="10rem"
      rowData={[]}
      columnDefs={columnDefs}
      onGridReady={({ api }) => onApi(api)}
    />
  )
}

type Table = {
  name: string
  Probe: (props: Version & ProbeProps) => React.JSX.Element
  /** A column that the user makes visible, which the page hides by default. */
  hiddenColumn: string
  /** A column that the user resizes. */
  resizedColumn: string
  /** A column that the page pins by default and the user unpins. */
  pinnedColumn: string
}

const tables: Table[] = [
  {
    name: 'Body stats',
    Probe: BodyStatsGridProbe,
    hiddenColumn: 'id',
    resizedColumn: 'weight',
    pinnedColumn: 'date',
  },
  {
    name: 'Activities',
    Probe: ActivitiesGridProbe,
    hiddenColumn: 'heartRateMin',
    resizedColumn: 'type',
    pinnedColumn: 'date',
  },
  {
    name: 'Events',
    Probe: EventsGridProbe,
    hiddenColumn: 'id',
    resizedColumn: 'id',
    pinnedColumn: 'name',
  },
]

describe.each(tables)('$name grid column order', ({ Probe }) => {
  it('keeps the order the user chose when the column definitions are rebuilt', async () => {
    let api: GridApi | undefined
    const renderProbe = (version: number) => (
      <ChakraProviderAthlify defaultTheme="light" storageKey="theme">
        <Probe version={version} onApi={(next) => (api = next)} />
      </ChakraProviderAthlify>
    )
    const { rerender } = render(renderProbe(0))
    await waitFor(() => expect(api).toBeDefined())
    const grid = api!
    const order = () => grid.getColumnState().map((column) => column.colId)

    const movable = grid
      .getColumnState()
      .find((column) => !column.hide && !column.pinned)!.colId
    grid.moveColumns([movable], grid.getColumnState().length - 1)
    const moved = order()
    expect(moved.at(-1)).toBe(movable)

    rerender(renderProbe(1))
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(order()).toEqual(moved)
  })
})

describe.each(tables)('$name grid column state', ({ Probe, hiddenColumn, resizedColumn, pinnedColumn }) => {
  it('keeps what the user changed when the column definitions are rebuilt', async () => {
    let api: GridApi | undefined
    const onApi = (next: GridApi) => {
      api = next
    }
    const renderProbe = (version: number) => (
      <ChakraProviderAthlify defaultTheme="light" storageKey="theme">
        <Probe version={version} onApi={onApi} />
      </ChakraProviderAthlify>
    )
    const { rerender } = render(renderProbe(0))
    await waitFor(() => expect(api).toBeDefined())
    const grid = api!
    const stateOf = (colId: string) => grid.getColumnState().find((column) => column.colId === colId)

    grid.setColumnsVisible([hiddenColumn], true)
    grid.setColumnWidths([{ key: resizedColumn, newWidth: 333 }])
    grid.setColumnsPinned([pinnedColumn], null)
    expect(stateOf(hiddenColumn)?.hide).toBe(false)
    expect(stateOf(resizedColumn)?.width).toBe(333)
    expect(stateOf(pinnedColumn)?.pinned).toBeFalsy()

    rerender(renderProbe(1))
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(stateOf(hiddenColumn)?.hide).toBe(false)
    expect(stateOf(resizedColumn)?.width).toBe(333)
    expect(stateOf(pinnedColumn)?.pinned).toBeFalsy()
  })
})
