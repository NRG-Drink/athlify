import { act, screen, waitFor, within } from '@testing-library/react'
import i18n from 'i18next'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EventsPage } from '../../../features/events/EventsPage'
import { toGraphQLDate } from '../../../features/events/useEventsPageState'
import { DEFAULT_FROM } from '../../../lib/period'
import {
  EVENTS_COLUMN_STORAGE_KEY,
  parseEventsColumnState,
  parseEventsFilterModel,
} from '../../../features/events/EventsGridState'
import { mockGridViewport } from '../../utils/gridViewport'
import type { EventEquipmentRecord } from '../../../features/events/eventEquipment'
import { eventTypes, otherType } from '../../utils/eventTypes'
import { renderWithRelay, type Handler } from '../../utils/relay'
import { createSavedViewsServer } from '../../utils/savedViews'
import {
  chooseView,
  clickInViewList,
  closeChip,
  createView,
  expectChosenView,
  expectNoChosenView,
  openChip,
  openViewList,
  toggleColumn,
  typeQuickFilter,
} from '../../utils/viewBar'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.removeItem(EVENTS_COLUMN_STORAGE_KEY)
})

/** Renders the page with the user's Event types; `handler` answers everything else. */
function renderEventsPage(
  ui: ReactElement,
  handler: Handler,
  options?: Parameters<typeof renderWithRelay>[2],
  hasEvents: boolean | (() => boolean) = false,
) {
  return renderWithRelay(
    ui,
    (operation, variables) =>
      operation === 'EventsPageQuery'
        ? {
            data: {
              eventTypes,
              tags: { __id: 'tags', nodes: eventTags },
              bikes: { nodes: [roadBike, oldBike] },
              gadgets: { nodes: [bikeComputer] },
              latest: {
                nodes: (typeof hasEvents === 'function' ? hasEvents() : hasEvents)
                  ? [{ id: 'RXZlbnQ6MQ==' }]
                  : [],
              },
            },
          }
        : handler(operation, variables),
    options,
  )
}

const roadBike = {
  id: 'Qmlrb==:1',
  brand: 'Canyon',
  model: 'Ultimate',
  nickname: null,
  deactivationDate: null,
}
const oldBike = {
  id: 'Qmlrb==:2',
  brand: 'Cube',
  model: 'Agree',
  nickname: 'Alter Renner',
  deactivationDate: '2020-01-01',
}
const bikeComputer = {
  id: 'R2FkZ==:1',
  brand: 'Garmin',
  model: 'Edge 840',
  nickname: null,
  deactivationDate: null,
}

const eventTags = [
  { id: 'tag-1', name: 'Rennen', color: 'RED' },
  { id: 'tag-2', name: 'Urlaub', color: 'BLUE' },
]

const emptyEvents = () => ({
  data: {
    events: { totalCount: 0, nodes: [], pageInfo: { endCursor: null, hasNextPage: false } },
  },
})

it('starts with the last 7 days', async () => {
  mockGridViewport()
  const { calls, user } = renderEventsPage(<EventsPage />, emptyEvents)

  await waitFor(() =>
    expect(calls('EventsManagementPageQuery')[0]).toMatchObject({
      where: {
        or: [
          { endDate: { gte: toGraphQLDate(DEFAULT_FROM) } },
          { and: [{ endDate: { eq: null } }, { startDate: { gte: toGraphQLDate(DEFAULT_FROM) } }] },
        ],
      },
    }),
  )
  expect(await screen.findByRole('button', { name: 'Zeitraum Letzte 7 Tage' })).toBeInTheDocument()
  const period = await openChip(user, 'Zeitraum')
  expect(within(period).getByRole('textbox', { name: 'Von' })).toHaveValue('now-7d')
})

it('tells apart no events at all from none in the last 7 days', async () => {
  mockGridViewport()
  const { user, router } = renderEventsPage(<EventsPage />, emptyEvents, { path: '/' }, true)

  expect(await screen.findByText('Keine passenden Events')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Alle anzeigen' }))

  expect(router.state.location.search).toBe('?from=')
})

it('says how to make the first event when there is none', async () => {
  mockGridViewport()
  renderEventsPage(<EventsPage />, emptyEvents)

  expect(await screen.findByText('Noch keine Events')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Erstes Event erfassen' })).toBeInTheDocument()
  expect(screen.queryByText('No Rows To Show')).not.toBeInTheDocument()
})

it('offers to show every event when filters hide them all', async () => {
  mockGridViewport()
  const { user } = renderEventsPage(<EventsPage />, emptyEvents, { path: '/?q=sturz' })

  expect(await screen.findByText('Keine passenden Events')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Alle anzeigen' }))

  expect(await screen.findByText('Noch keine Events')).toBeInTheDocument()
})

it('restores URL filters and sorting plus locally saved column visibility', async () => {
  mockGridViewport()
  localStorage.setItem(
    EVENTS_COLUMN_STORAGE_KEY,
    JSON.stringify([
      { colId: 'id', width: 100, pinned: 'left' },
      { colId: 'name', width: 300 },
      { colId: 'startDate', width: 180 },
      { colId: 'endDate', width: 180 },
      { colId: 'type', width: 120 },
      { colId: 'tags', width: 120 },
      { colId: 'description', width: 400, hide: true },
    ]),
  )
  const query = new URLSearchParams({
    q: 'journey',
    from: '2026-01-01',
    gridFilters: JSON.stringify({
      name: { filter: 'trail', type: 'contains' },
      type: { values: ['type-repair'] },
    }),
    gridSort: JSON.stringify([{ colId: 'name', sort: 'desc' }]),
  })

  const savedViews = createSavedViewsServer()
  const { calls, router, user } = renderEventsPage(
    <EventsPage />,
    (operation, variables) => savedViews.handle(operation, variables) ?? emptyEvents(),
    { path: `/?${query.toString()}` },
  )

  await screen.findByRole('grid')
  await waitFor(() => {
    expect(calls('EventsManagementPageQuery')).toContainEqual(
      expect.objectContaining({
        order: [{ name: 'DESC' }, { id: 'ASC' }],
        where: {
          and: [
            {
              and: [
                {
                  or: [
                    { endDate: { gte: '2026-01-01' } },
                    { and: [{ endDate: { eq: null } }, { startDate: { gte: '2026-01-01' } }] },
                  ],
                },
                {
                  or: [{ name: { contains: 'journey' } }, { description: { contains: 'journey' } }],
                },
              ],
            },
            { name: { contains: 'trail' } },
            { type: { id: { in: ['type-repair'] } } },
          ],
        },
      }),
    )
  })

  const display = await openChip(user, 'Darstellung')
  const descriptionColumn = within(display).getByRole('checkbox', { name: 'Beschreibung' })
  expect(descriptionColumn).not.toBeChecked()
  await user.click(descriptionColumn)
  await closeChip(user)
  await waitFor(() => {
    expect(
      parseEventsColumnState(localStorage.getItem(EVENTS_COLUMN_STORAGE_KEY)).find(
        ({ colId }) => colId === 'description',
      )?.hide,
    ).toBe(false)
  })
  await waitFor(() => {
    expect(router.state.location.search).toContain('filter.name.filter=trail')
    expect(router.state.location.search).toContain('filter.type.values=type-repair')
    expect(router.state.location.search).toContain('sort=-name')
    expect(router.state.location.search).not.toContain('grid')
  })

  await createView(user, 'Reiseansicht')

  await waitFor(() => expect(savedViews.of('EVENTS')).toHaveLength(1))
  const savedView = savedViews.of('EVENTS')[0]!
  const savedData = savedView.data as { columns: { colId: string; hide?: boolean }[] }
  expect(savedView).toMatchObject({ name: 'Reiseansicht' })
  expect(savedView.data).toMatchObject({
    filters: {
      quick: 'journey',
      from: '2026-01-01',
      grid: {
        name: { filter: 'trail', type: 'contains' },
        type: { values: ['type-repair'] },
      },
    },
    sort: [{ colId: 'name', sort: 'desc' }],
  })
  expect(savedData.columns.find(({ colId }) => colId === 'description')?.hide).toBe(false)

  await toggleColumn(user, 'Beschreibung')
  await typeQuickFilter(user, 'different')
  await waitFor(() => {
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('different')
  })
  await user.click(screen.getByRole('button', { name: 'Verwerfen' }))
  await waitFor(() => {
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('journey')
  })
  const shown = await openChip(user, 'Darstellung')
  await waitFor(() => {
    expect(within(shown).getByRole('checkbox', { name: 'Beschreibung' })).toBeChecked()
  })
  await closeChip(user)
  await clickInViewList(user, 'Löschen')
  await waitFor(() => expect(savedViews.of('EVENTS')).toEqual([]))
}, 20000)

it('deletes a row and reloads with the active filter and sorting intact', async () => {
  mockGridViewport()
  let deleted = false
  const { calls, user } = renderEventsPage(
    <EventsPage />,
    (operation) => {
      if (operation === 'EventsGridDeleteMutation') {
        deleted = true
        return { data: { deleteEvent: 'Event:1' } }
      }
      return {
        data: {
          events: {
            totalCount: deleted ? 0 : 1,
            nodes: deleted
              ? []
              : [
                  {
                    id: 'RXZlbnQ6MQ==',
                    name: 'Deleted event',
                    startDate: '2026-01-01',
                    endDate: null,
                    description: null,
                    type: otherType,
                    tags: [],
                  },
                ],
            pageInfo: { endCursor: null, hasNextPage: false },
          },
        },
      }
    },
    {
      path: `/?from=&gridFilters=${encodeURIComponent(JSON.stringify({ name: { filter: 'Deleted event', type: 'contains' } }))}&gridSort=${encodeURIComponent(JSON.stringify([{ colId: 'name', sort: 'desc' }]))}`,
    },
  )

  await screen.findByText('Deleted event', {}, { timeout: 5000 })
  const eventRow = screen.getByText('Deleted event').closest<HTMLElement>('[role="row"]')!
  await user.click(
    within(eventRow).getByRole('button', { name: 'Event «Deleted event» vom 01.01.2026 löschen' }),
  )
  const confirmation = await screen.findByRole('alertdialog', { name: 'Event löschen?' })
  expect(confirmation).toHaveTextContent(
    'Das Event «Deleted event» vom 01.01.2026 wird endgültig gelöscht.',
  )
  expect(calls('EventsGridDeleteMutation')).toEqual([])
  await user.click(within(confirmation).getByRole('button', { name: 'Löschen' }))
  await waitFor(() => expect(screen.queryByText('Deleted event')).not.toBeInTheDocument())
  expect(calls('EventsGridDeleteMutation')).toEqual([{ id: 'RXZlbnQ6MQ==' }])
  await waitFor(() => {
    expect(calls('EventsManagementPageQuery').at(-1)).toMatchObject({
      order: [{ name: 'DESC' }, { id: 'ASC' }],
      where: { name: { contains: 'Deleted event' } },
    })
  })
})

it('offers the first event again after the last one is deleted', async () => {
  mockGridViewport()
  let deleted = false
  const only = {
    id: 'RXZlbnQ6MQ==',
    name: 'Only event',
    startDate: '2026-01-01',
    endDate: null,
    description: null,
    type: otherType,
    tags: [],
  }
  const { user } = renderEventsPage(
    <EventsPage />,
    (operation) => {
      if (operation === 'EventsGridDeleteMutation') {
        deleted = true
        return { data: { deleteEvent: only.id } }
      }
      return {
        data: {
          events: {
            totalCount: deleted ? 0 : 1,
            nodes: deleted ? [] : [only],
            pageInfo: { endCursor: null, hasNextPage: false },
          },
        },
      }
    },
    undefined,
    () => !deleted,
  )

  await user.click(
    await screen.findByRole('button', { name: 'Event «Only event» vom 01.01.2026 löschen' }),
  )
  const confirmation = await screen.findByRole('alertdialog', { name: 'Event löschen?' })
  await user.click(within(confirmation).getByRole('button', { name: 'Löschen' }))

  expect(await screen.findByText('Noch keine Events')).toBeInTheDocument()
  // The row is gone, so the count line takes the focus.
  await waitFor(() => expect(screen.getByText('0 Events')).toHaveFocus())
})

it('keeps the event when deleting it is cancelled', async () => {
  mockGridViewport()
  const { calls, user } = renderEventsPage(<EventsPage />, () => ({
    data: {
      events: {
        totalCount: 1,
        nodes: [
          {
            id: 'RXZlbnQ6MQ==',
            name: 'Kept event',
            startDate: '2026-01-01',
            endDate: null,
            description: null,
            type: otherType,
            tags: [],
          },
        ],
        pageInfo: { endCursor: null, hasNextPage: false },
      },
    },
  }))

  await user.click(
    await screen.findByRole('button', { name: 'Event «Kept event» vom 01.01.2026 löschen' }),
  )
  const confirmation = await screen.findByRole('alertdialog', { name: 'Event löschen?' })
  await user.click(within(confirmation).getByRole('button', { name: 'Abbrechen' }))

  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  expect(screen.getByText('Kept event')).toBeInTheDocument()
  expect(calls('EventsGridDeleteMutation')).toEqual([])
})

it('refreshes server-filtered rows after a successful cell edit', async () => {
  mockGridViewport()
  let updated = false
  const { calls, user } = renderEventsPage(
    <EventsPage />,
    (operation) => {
      if (operation === 'EventsGridUpdateMutation') {
        updated = true
        return {
          data: {
            updateEvent: {
              id: 'RXZlbnQ6MQ==',
              name: 'No longer matching',
              startDate: '2026-01-01',
              endDate: null,
              description: null,
              type: otherType,
              tags: [],
            },
          },
        }
      }
      return {
        data: {
          events: {
            totalCount: updated ? 0 : 1,
            nodes: updated
              ? []
              : [
                  {
                    id: 'RXZlbnQ6MQ==',
                    name: 'Matching event',
                    startDate: '2026-01-01',
                    endDate: null,
                    description: null,
                    type: otherType,
                    tags: [],
                  },
                ],
            pageInfo: { endCursor: null, hasNextPage: false },
          },
        },
      }
    },
    {
      path: '/?from=&filter.name.filter=Matching&filter.name.type=contains',
    },
  )

  await screen.findByText('Matching event')
  await user.dblClick(screen.getByText('Matching event'))
  const nameEditor = await screen.findByDisplayValue('Matching event')
  await user.clear(nameEditor)
  await user.type(nameEditor, 'No longer matching{Enter}')

  await waitFor(() => {
    expect(calls('EventsGridUpdateMutation')).toHaveLength(1)
    expect(screen.queryByText('Matching event')).not.toBeInTheDocument()
  })
  expect(calls('EventsManagementPageQuery').at(-1)).toMatchObject({
    where: { name: { contains: 'Matching' } },
  })
})

it('accepts localized date filters and writes ISO dates to the URL', async () => {
  mockGridViewport()
  const { router, user } = renderEventsPage(
    <EventsPage />,
    () => ({
      data: {
        events: {
          totalCount: 0,
          nodes: [],
          pageInfo: { endCursor: null, hasNextPage: false },
        },
      },
    }),
    { path: '/?from=' },
  )

  await screen.findByRole('grid')
  const period = await openChip(user, 'Zeitraum')
  const fromFilter = within(period).getByRole('textbox', { name: 'Von' })
  expect(fromFilter).toHaveValue('')
  await user.type(fromFilter, '12.02.2026')

  await waitFor(() => {
    expect(new URLSearchParams(router.state.location.search).get('from')).toBe('2026-02-12')
  })
})

it('pins a new event through active filters until the user unpins it', async () => {
  mockGridViewport()
  const filters = new URLSearchParams({
    q: 'unmatched',
    from: '2026-01-01',
    gridFilters: JSON.stringify({ name: { filter: 'unmatched', type: 'contains' } }),
    gridSort: JSON.stringify([{ colId: 'name', sort: 'desc' }]),
  })
  const { calls, user, router } = renderEventsPage(
    <EventsPage />,
    (operation) => {
      if (operation === 'EventsGridCreateMutation') {
        return {
          data: {
            createEvent: {
              id: 'RXZlbnQ6Mg==',
              name: 'Neues Event',
              startDate: new Date().toLocaleDateString('sv-SE'),
              endDate: null,
              description: null,
              type: otherType,
              tags: [],
            },
          },
        }
      }
      if (operation === 'EventsGridUpdateMutation') {
        return {
          data: {
            updateEvent: {
              id: 'RXZlbnQ6Mg==',
              name: 'Überarbeitetes Event',
              startDate: new Date().toLocaleDateString('sv-SE'),
              endDate: null,
              description: null,
              type: otherType,
              tags: [],
            },
          },
        }
      }
      return {
        data: {
          events: {
            totalCount: 0,
            nodes: [],
            pageInfo: { endCursor: null, hasNextPage: false },
          },
        },
      }
    },
    { path: `/?${filters.toString()}` },
  )

  await screen.findByRole('grid')
  await user.click(screen.getByRole('button', { name: 'Event hinzufügen' }))

  await screen.findByText('Neues Event')
  expect(
    screen.getByRole('button', { name: /^Anheftung von «Neues Event» vom .+ lösen$/ }),
  ).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Event hinzufügen' })).toBeEnabled()
  await waitFor(() => {
    const search = new URLSearchParams(router.state.location.search)
    expect(search.get('q')).toBe('unmatched')
    expect(search.get('from')).toBe('2026-01-01')
    expect(parseEventsFilterModel(search)).toMatchObject({
      name: { filter: 'unmatched', type: 'contains' },
    })
    expect(search.getAll('sort')).toEqual(['-name'])
  })
  expect(calls('EventsGridCreateMutation')).toEqual([
    {
      event: {
        name: 'Neues Event',
        startDate: new Date().toLocaleDateString('sv-SE'),
        typeId: null,
        bikeId: null,
        gadgetId: null,
        description: null,
        endDate: null,
        tagIds: [],
      },
    },
  ])

  await user.dblClick(screen.getByText('Neues Event'))
  const nameEditor = await screen.findByDisplayValue('Neues Event')
  await user.clear(nameEditor)
  await user.type(nameEditor, 'Überarbeitetes Event{Enter}')
  await waitFor(() => {
    expect(calls('EventsGridUpdateMutation')).toEqual([
      {
        id: 'RXZlbnQ6Mg==',
        event: {
          name: 'Überarbeitetes Event',
          startDate: new Date().toLocaleDateString('sv-SE'),
          endDate: null,
          description: null,
          typeId: otherType.id,
          bikeId: null,
          gadgetId: null,
          tagIds: [],
        },
      },
    ])
  })
  expect(await screen.findByText('Überarbeitetes Event')).toBeInTheDocument()

  await user.click(
    await screen.findByRole('button', {
      name: /^Anheftung von «Überarbeitetes Event» vom .+ lösen$/,
    }),
  )
  await waitFor(() => {
    expect(screen.queryByText('Überarbeitetes Event')).not.toBeInTheDocument()
  })
  expect(screen.getByRole('button', { name: 'Event hinzufügen' })).toBeEnabled()
})

it('lets the user pin and unpin an existing event row', async () => {
  mockGridViewport()
  const { user } = renderEventsPage(<EventsPage />, () => ({
    data: {
      events: {
        totalCount: 1,
        nodes: [
          {
            id: 'RXZlbnQ6Mw==',
            name: 'Existing event',
            startDate: '2026-01-01',
            endDate: null,
            description: null,
            type: otherType,
            tags: [],
          },
        ],
        pageInfo: { endCursor: null, hasNextPage: false },
      },
    },
  }))

  await screen.findByText('Existing event')
  await user.click(
    screen.getByRole('button', { name: 'Event «Existing event» vom 01.01.2026 anheften' }),
  )
  await waitFor(() => {
    expect(screen.getAllByText('Existing event')).toHaveLength(2)
  })

  await user.click(
    screen.getAllByRole('button', {
      name: 'Anheftung von «Existing event» vom 01.01.2026 lösen',
    })[0],
  )
  await waitFor(() => {
    expect(screen.getAllByText('Existing event')).toHaveLength(1)
  })
})

it('explains a column in a tooltip on its header', async () => {
  mockGridViewport()
  const savedViews = createSavedViewsServer()
  const { user } = renderEventsPage(
    <EventsPage />,
    (operation, variables) => savedViews.handle(operation, variables) ?? emptyEvents(),
  )

  await screen.findByRole('group', { name: 'Ansichten' })

  // The grid may render its header again while the page settles, so hover the current header.
  await waitFor(
    async () => {
      const header = screen.getByText('Name', { selector: 'span[tabindex="0"]' })
      await user.unhover(header)
      await user.hover(header)
      expect(
        await screen.findByText(
          'Name des Events, z. B. ein Rennen oder eine Trainingsphase.',
          undefined,
          { timeout: 1000 },
        ),
      ).toBeInTheDocument()
    },
    { timeout: 8000 },
  )
})

it('lets the user put the views in another order, which the number keys follow', async () => {
  mockGridViewport()
  const savedViews = createSavedViewsServer(
    ['Alle Events', 'Reparaturen'].map((name, index) => ({
      id: `SavedView:${index + 1}`,
      scope: 'EVENTS' as const,
      name,
      version: 1,
      data: { filters: { quick: '', from: '', to: '', grid: {} }, sort: [], columns: [] },
    })),
  )
  const { user } = renderEventsPage(
    <EventsPage />,
    (operation, variables) => savedViews.handle(operation, variables) ?? emptyEvents(),
  )

  const list = await openViewList(user)
  const handle = within(list).getByRole('button', { name: '„Reparaturen“ verschieben' })
  handle.focus()
  await user.keyboard('{ArrowUp}')
  await waitFor(() =>
    expect(savedViews.of('EVENTS').map(({ name }) => name)).toEqual(['Reparaturen', 'Alle Events']),
  )
  expect(handle).toHaveFocus()
  await closeChip(user)
  await user.keyboard('1')

  await expectChosenView('Reparaturen')
})

it('selects a saved view only when the user picks it and lets the user choose none again', async () => {
  mockGridViewport()
  const emptyFilters = { quick: '', from: '', to: '', grid: {} }
  const nameColumn = { colId: 'name', width: 300, pinned: 'left' }
  const savedViews = createSavedViewsServer([
    {
      id: 'SavedView:1',
      scope: 'EVENTS',
      name: 'Alle Events',
      version: 1,
      data: { filters: emptyFilters, sort: [], columns: [nameColumn] },
    },
    {
      id: 'SavedView:2',
      scope: 'EVENTS',
      name: 'Reparaturen',
      version: 1,
      data: {
        filters: { ...emptyFilters, quick: 'repair' },
        sort: [],
        columns: [nameColumn],
      },
    },
  ])
  const { router, user } = renderEventsPage(
    <EventsPage />,
    (operation, variables) => savedViews.handle(operation, variables) ?? emptyEvents(),
  )
  const deleteButton = async () => {
    const popover = await openViewList(user)
    return within(popover).getByRole('button', { name: 'Löschen' })
  }

  await expectNoChosenView()
  expect(await deleteButton()).toBeDisabled()
  await closeChip(user)

  await chooseView(user, 'Reparaturen')
  await waitFor(() =>
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('repair'),
  )
  await expectChosenView('Reparaturen')

  await clickInViewList(user, 'Keine Ansicht')
  await expectNoChosenView()
  expect(await deleteButton()).toBeDisabled()
  await closeChip(user)

  await chooseView(user, 'Alle Events')
  await waitFor(() =>
    expect(new URLSearchParams(router.state.location.search).has('q')).toBe(false),
  )
  await expectChosenView('Alle Events')
  expect(await deleteButton()).toBeEnabled()
})

it('shows the rows when the language changes while the first page is loading', async () => {
  mockGridViewport()
  let releaseFirstPage!: () => void
  const firstPageGate = new Promise<void>((resolve) => {
    releaseFirstPage = resolve
  })
  let requests = 0
  const { calls } = renderEventsPage(<EventsPage />, async (operation) => {
    if (operation !== 'EventsManagementPageQuery') return { data: {} }
    if (requests++ === 0) await firstPageGate
    return {
      data: {
        events: {
          totalCount: 1,
          nodes: [
            {
              id: 'RXZlbnQ6MQ==',
              name: 'Loaded after language change',
              startDate: '2026-01-01',
              endDate: null,
              description: null,
              type: otherType,
              tags: [],
            },
          ],
          pageInfo: { endCursor: null, hasNextPage: false },
        },
      },
    }
  })

  await waitFor(() => expect(calls('EventsManagementPageQuery')).not.toHaveLength(0))
  await act(() => i18n.changeLanguage('en'))
  releaseFirstPage()

  await screen.findByText('Loaded after language change', {}, { timeout: 5000 })
})

describe('entity pickers in the events grid', () => {
  const eventRow = {
    id: 'RXZlbnQ6MQ==',
    name: 'Trail',
    startDate: '2026-01-01',
    endDate: null,
    description: null,
    type: otherType,
    tags: [],
    equipment: null as null | EventEquipmentRecord,
  }
  const withoutTags = ['id', 'startDate', 'endDate', 'description', 'delete', 'tags']
  const linkedBike = { __typename: 'Bike', ...roadBike }
  const linkedGadget = { __typename: 'Gadget', ...bikeComputer }

  function renderWithOneEvent(
    row: typeof eventRow = eventRow,
    hidden: string[] = ['id', 'startDate', 'endDate', 'description', 'delete'],
  ) {
    mockGridViewport()
    localStorage.setItem(
      EVENTS_COLUMN_STORAGE_KEY,
      JSON.stringify(
        hidden.map((colId) => ({
          colId,
          hide: true,
        })),
      ),
    )
    return renderEventsPage(<EventsPage />, (operation) => {
      if (operation === 'EventsGridUpdateMutation') {
        return { data: { updateEvent: row } }
      }
      return {
        data: {
          events: {
            totalCount: 1,
            nodes: [row],
            pageInfo: { endCursor: null, hasNextPage: false },
          },
        },
      }
    })
  }

  async function eventCell(colId: string) {
    await screen.findByText('Trail')
    return waitFor(() => {
      const cell = document.querySelector<HTMLElement>(
        `[role="row"] [role="gridcell"][col-id="${colId}"]`,
      )
      if (!cell) throw new Error(`no ${colId} cell`)
      return cell
    })
  }

  it('picks the type by searching and confirming with Enter', async () => {
    const { calls, user } = renderWithOneEvent()

    await screen.findByText('Trail')
    await user.click(await eventCell('type'))
    await screen.findByRole('combobox', { name: 'Typ' })
    await user.keyboard('rep{Enter}')

    await waitFor(() =>
      expect(calls('EventsGridUpdateMutation')[0]).toMatchObject({
        event: { typeId: 'type-repair' },
      }),
    )
  })

  it('picks several tags and saves them together', async () => {
    const { calls, user } = renderWithOneEvent()

    await user.click(await eventCell('tags'))
    await user.keyboard(' {ArrowDown} {Enter}')

    await waitFor(() =>
      expect(calls('EventsGridUpdateMutation')[0]).toMatchObject({
        event: { tagIds: ['tag-1', 'tag-2'] },
      }),
    )
  })

  it('shows the linked equipment', async () => {
    renderWithOneEvent({ ...eventRow, equipment: linkedBike }, withoutTags)

    expect(
      await within(await eventCell('equipment')).findByText('Canyon Ultimate'),
    ).toBeInTheDocument()
  })

  it('keeps showing deactivated equipment of an event', async () => {
    renderWithOneEvent({ ...eventRow, equipment: { __typename: 'Bike', ...oldBike } }, withoutTags)

    expect(
      await within(await eventCell('equipment')).findByText('Alter Renner (ausser Betrieb)'),
    ).toBeInTheDocument()
  })

  it('picks a bicycle and a gadget in the same picker and saves one link', async () => {
    const { calls, user } = renderWithOneEvent(eventRow, withoutTags)

    await user.click(await eventCell('equipment'))
    await screen.findByRole('combobox', { name: 'Ausrüstung' })
    expect(screen.getByText('Canyon Ultimate')).toBeInTheDocument()
    expect(screen.getByText('Garmin Edge 840')).toBeInTheDocument()
    expect(screen.getByText(/Alter Renner/)).toBeInTheDocument()
    await user.keyboard('gar{Enter}')

    await waitFor(() =>
      expect(calls('EventsGridUpdateMutation')[0]).toMatchObject({
        event: { bikeId: null, gadgetId: bikeComputer.id },
      }),
    )
  })

  it('keeps the equipment link when another field is edited', async () => {
    const { calls, user } = renderWithOneEvent(
      { ...eventRow, equipment: linkedGadget },
      withoutTags,
    )

    await user.click(await eventCell('type'))
    await screen.findByRole('combobox', { name: 'Typ' })
    await user.keyboard('rep{Enter}')

    await waitFor(() =>
      expect(calls('EventsGridUpdateMutation')[0]).toMatchObject({
        event: { typeId: 'type-repair', bikeId: null, gadgetId: bikeComputer.id },
      }),
    )
  })
})
