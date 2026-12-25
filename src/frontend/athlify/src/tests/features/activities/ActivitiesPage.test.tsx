import { dayStartIso } from '../../../features/body-stats/BodyStatsGridQuery'
import { DEFAULT_FROM } from '../../../lib/period'
import { GRID_PAGE_SIZE } from '../../../components/ag-grid/gridPaging'
import { formatDateTime } from '../../../lib/dates'
import userEvent from '@testing-library/user-event'
import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActivitiesPage } from '../../../features/activities/ActivitiesPage'
import {
  ACTIVITIES_COLUMN_STORAGE_KEY,
  activitiesColumnIds,
} from '../../../features/activities/ActivitiesGridState'
import { mockGridViewport } from '../../utils/gridViewport'
import { createTestEnvironment, renderWithRelay } from '../../utils/relay'
import { activityTypes, roadType } from '../../utils/activityTypes'
import { mockResizableViewport, mockWideViewport } from '../../utils/mockViewport'
import { createSavedViewsServer } from '../../utils/savedViews'
import { expectChosenView, openChip, typeQuickFilter } from '../../utils/viewBar'

const activity: Record<string, unknown> & { id: string } = {
  __typename: 'Activity',
  id: 'activity-1',
  date: '2026-10-16T08:00:00Z',
  type: roadType,
  time: 5400,
  distance: 42.5,
  averageSpeed: 28.3,
  elevationGain: null,
  tss: null,
  source: null,
  wahooWorkoutId: null,
  merge: null,
  description: null,
  heartRateMin: null,
  heartRateMax: null,
  heartRateAverage: null,
  mood: null,
  effort: null,
  wind: null,
  bike: null,
  gadgets: [],
  tags: [],
}

const richActivity: typeof activity = {
  ...activity,
  id: 'activity-2',
  date: '2026-10-15T18:30:00Z',
  description: 'Feierabendrunde am See',
  heartRateMin: 120,
  heartRateMax: 170,
  heartRateAverage: 142,
  mood: 4,
  effort: 7,
  wind: 2,
  gadgets: [{ id: 'gadget-1', brand: 'Garmin', model: 'Edge', nickname: null }],
  tags: [{ id: 'tag-1', name: 'Training' }],
}

const response = (nodes = [activity]) => ({
  data: {
    activities: {
      totalCount: nodes.length,
      nodes,
      pageInfo: {
        hasNextPage: false,
        endCursor: nodes.at(-1)?.id ?? null,
      },
    },
    latest: { nodes: [] },
    activityTypes,
    bikes: { nodes: [], pageInfo: { hasNextPage: false } },
    gadgets: { nodes: [], pageInfo: { hasNextPage: false } },
    tags: { nodes: [], pageInfo: { hasNextPage: false } },
  },
})

async function findActivitiesGrid() {
  const grid = await screen.findByRole('grid')
  await waitFor(() => expect(within(grid).getAllByRole('columnheader').length).toBeGreaterThan(0))
  return grid
}

function showColumns(...columnIds: (typeof activitiesColumnIds)[number][]) {
  const visible = new Set(columnIds)
  window.localStorage.setItem(
    ACTIVITIES_COLUMN_STORAGE_KEY,
    JSON.stringify(activitiesColumnIds.map((colId) => ({ colId, hide: !visible.has(colId) }))),
  )
}

async function columnHeader(grid: HTMLElement, label: string) {
  return within(grid).findByRole('columnheader', { name: new RegExp(label) })
}

beforeEach(() => mockGridViewport())
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.localStorage.removeItem(ACTIVITIES_COLUMN_STORAGE_KEY)
})

describe('ActivitiesPage', () => {
  it('renders an activity and requests the last 7 days in the default server order', async () => {
    showColumns('date', 'type')
    const { calls } = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    await within(grid).findByText('Strasse')
    await waitFor(() => expect(calls('ActivitiesTablePageQuery')).toHaveLength(1))
    expect(calls('ActivitiesTablePageQuery')[0]).toMatchObject({
      first: GRID_PAGE_SIZE,
      where: { date: { gte: dayStartIso(DEFAULT_FROM) } },
      order: [{ date: 'DESC' }, { id: 'DESC' }],
    })
  })

  it('keeps the page visible while the lookups refresh after returning to it', async () => {
    showColumns('date', 'type')
    let holdLookups = false
    let releaseLookups: (() => void) | undefined
    const relay = createTestEnvironment(async (operation) => {
      if (holdLookups && operation === 'ActivitiesPageQuery') {
        await new Promise<void>((resolve) => {
          releaseLookups = resolve
        })
      }
      return response()
    })
    const options = {
      path: '/activities',
      routePath: '/activities',
      testEnvironment: relay,
    }

    const { router } = renderWithRelay(<ActivitiesPage />, () => response(), {
      ...options,
      otherRoutes: [{ path: '/other', element: <div /> }],
    })
    await screen.findByText('Strasse')
    holdLookups = true
    await act(async () => router.navigate('/other'))
    await act(async () => router.navigate('/activities'))

    await waitFor(() => expect(relay.calls('ActivitiesPageQuery')).toHaveLength(2))
    expect(await screen.findByText('Strasse')).toBeInTheDocument()
    await act(async () => releaseLookups?.())
  })

  it('keeps the chosen saved view when the page is opened again', async () => {
    window.localStorage.setItem('athlify.activities.view.v1', 'view-1')
    const savedViews = createSavedViewsServer([
      { id: 'view-1', scope: 'ACTIVITIES', name: 'Meine Ansicht', version: 1, data: { query: '' } },
    ])
    const open = () =>
      renderWithRelay(
        <ActivitiesPage />,
        (operation, variables) => savedViews.handle(operation, variables) ?? response(),
        { path: '/activities', routePath: '/activities' },
      )

    const first = open()
    await findActivitiesGrid()
    first.unmount()
    open()

    await findActivitiesGrid()
    await expectChosenView('Meine Ansicht')
  })

  it.each([
    ['keeps the columns of a chosen view', 'view-1', true],
    ['hides the wide-screen columns without a view', '', false],
  ])('%s when the screen gets narrower', async (_, chosen, stillShown) => {
    const resize = mockResizableViewport(100)
    showColumns('date', 'type', 'heartRate')
    window.localStorage.setItem('athlify.activities.view.v1', chosen)
    const savedViews = createSavedViewsServer([
      { id: 'view-1', scope: 'ACTIVITIES', name: 'Puls', version: 1, data: { query: '' } },
    ])
    const { user } = renderWithRelay(
      <ActivitiesPage />,
      (operation, variables) => savedViews.handle(operation, variables) ?? response(),
      { path: '/activities', routePath: '/activities' },
    )
    const grid = await findActivitiesGrid()
    await columnHeader(grid, 'Datum')
    if (chosen) await expectChosenView('Puls')

    act(() => resize(80))

    const popover = await openChip(user, 'Darstellung')
    const heartRate = within(popover).getByRole('checkbox', { name: 'Ø Herzfrequenz' })
    await waitFor(() => expect(heartRate).toHaveProperty('checked', stillShown))
  })

  it('shows the add action for an empty first-use grid', async () => {
    renderWithRelay(<ActivitiesPage />, () => response([]), {
      path: '/activities',
      routePath: '/activities',
    })

    await findActivitiesGrid()
    expect(await screen.findByRole('button', { name: 'Aktivität erfassen' })).toBeInTheDocument()
  })

  it('tells an account without activities that there are none yet', async () => {
    renderWithRelay(<ActivitiesPage />, () => response([]), {
      path: '/activities',
      routePath: '/activities',
    })

    expect(await screen.findByText('Noch keine Aktivitäten')).toBeInTheDocument()
    expect(screen.queryByText('Keine passenden Aktivitäten')).not.toBeInTheDocument()
  })

  it('shows the filtered empty state and resets filters without changing the sort', async () => {
    const { calls, router, user } = renderWithRelay(<ActivitiesPage />, () => response([]), {
      path: '/activities?from=&type=type-indoor&sort=-distance',
      routePath: '/activities',
    })

    await screen.findByText('Keine passenden Aktivitäten')
    await waitFor(() =>
      expect(calls('ActivitiesTablePageQuery')[0]).toMatchObject({
        where: { type: { id: { in: ['type-indoor'] } } },
      }),
    )
    const resetButtons = await screen.findAllByRole('button', { name: 'Alle anzeigen' })
    await user.click(resetButtons[0])
    expect(router.state.location.search).toBe('?from=&sort=-distance')
    expect(await screen.findByText('Noch keine Aktivitäten')).toBeInTheDocument()
  })

  it('shows localized date and start time in the date cell without a source column', async () => {
    showColumns('date', 'type')
    renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    await screen.findByText('Strasse')
    await waitFor(() => expect(grid.querySelector('time')).not.toBeNull())
    const time = grid.querySelector('time')
    expect(time).toHaveAttribute('datetime', activity.date)
    expect(time).toHaveTextContent(formatDateTime(new Date(activity.date as string)))
    expect(time?.textContent).toMatch(/^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}$/)
    expect(await columnHeader(grid, 'Datum')).toBeInTheDocument()
    expect(within(grid).queryByRole('columnheader', { name: /Quelle/ })).not.toBeInTheDocument()
  })

  it('shows the duration value and unit in its header', async () => {
    showColumns('date', 'time')
    renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    await within(grid).findByText('1:30:00')
    const header = await columnHeader(grid, 'Dauer')
    expect(header).toHaveTextContent('Std:Min:Sek')
  })

  it('renders description and heart rate details in their visible columns', async () => {
    showColumns('date', 'description')
    renderWithRelay(<ActivitiesPage />, () => response([richActivity]), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    expect(await within(grid).findByText('Feierabendrunde am See')).toBeInTheDocument()
  })

  it('explains a column in a tooltip on its header', async () => {
    showColumns('date')
    const { user } = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities',
      routePath: '/activities',
    })
    const grid = await findActivitiesGrid()

    await user.hover(await within(grid).findByText('Datum', { selector: 'span[tabindex="0"]' }))
    expect(
      await screen.findByText(/Beginn der Fahrt\. Die Liste ist standardmässig/),
    ).toBeInTheDocument()
  })

  it('shows average heart rate with its range as a tooltip', async () => {
    mockWideViewport()
    showColumns('heartRate')
    renderWithRelay(<ActivitiesPage />, () => response([richActivity]), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    expect(await within(grid).findByText('142')).toHaveAttribute('title', '120–170')
  })

  it('renders effort and mood with their accessible labels', async () => {
    mockWideViewport()
    showColumns('effort', 'mood')
    renderWithRelay(<ActivitiesPage />, () => response([richActivity]), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    expect(await within(grid).findByTitle('Hart')).toHaveTextContent('7🥵Hart')
    expect(within(grid).getByTitle('Gut')).toHaveTextContent('4🙂Gut')
    expect(within(grid).getByTitle('Gut')).toHaveAttribute('aria-label', 'Gut (4)')
  })

  it('renders wind with its accessible label', async () => {
    mockWideViewport()
    showColumns('wind')
    renderWithRelay(<ActivitiesPage />, () => response([richActivity]), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    expect(await within(grid).findByTitle('Leicht')).toHaveTextContent('2🍃Leicht')
  })

  it('renders gadgets and tag chips, folding the tags that do not fit into +N', async () => {
    mockWideViewport()
    showColumns('gadgets', 'tags')
    const manyTags = {
      ...richActivity,
      tags: ['Eins', 'Zwei', 'Drei', 'Vier', 'Fuenf'].map((name) => ({ id: name, name })),
    }
    renderWithRelay(<ActivitiesPage />, () => response([manyTags]), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    expect(await within(grid).findByText('Garmin Edge')).toBeInTheDocument()
    expect(within(grid).getByText('Eins')).toBeVisible()
    expect(within(grid).getByText('Zwei')).not.toBeVisible()
    expect(within(grid).getByText('+4')).toBeVisible()
  })

  it('shows gadgets as preview chips with an overflow for the rest', async () => {
    mockWideViewport()
    showColumns('gadgets')
    const two = {
      ...richActivity,
      gadgets: [
        { id: 'gadget-1', brand: 'Garmin', model: 'Edge', nickname: null },
        { id: 'gadget-2', brand: 'Wahoo', model: 'Elemnt', nickname: null },
      ],
    }
    renderWithRelay(<ActivitiesPage />, () => response([two]), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    expect(
      await within(grid).findByRole('button', { name: 'Garmin Edge, Details anzeigen' }),
    ).toBeVisible()
    expect(within(grid).getByText('Wahoo Elemnt')).not.toBeVisible()
    expect(within(grid).getByLabelText('1 weitere: Wahoo Elemnt')).toHaveTextContent('+1')
  })

  it('uses the server order for rows when a sort is read from the URL', async () => {
    showColumns('date')
    const { calls } = renderWithRelay(
      <ActivitiesPage />,
      () => response([activity, richActivity]),
      { path: '/activities?sort=-heartRate', routePath: '/activities' },
    )

    const grid = await findActivitiesGrid()
    await waitFor(() => expect(grid.querySelectorAll('time')).toHaveLength(2))
    expect(calls('ActivitiesTablePageQuery')[0]).toMatchObject({
      order: [{ heartRateAverage: 'DESC' }, { id: 'DESC' }],
    })
    const dates = [...grid.querySelectorAll('time')].map((time) => time.getAttribute('datetime'))
    expect(dates).toEqual([activity.date, richActivity.date])
  })

  it('does not sort by activity type', async () => {
    showColumns('type')
    const { router, user } = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    const header = await columnHeader(grid, 'Typ')
    await user.click(header)
    expect(router.state.location.search).toBe('')
    expect(header).not.toHaveAttribute('aria-sort')
  })

  it('shows the sync ID of imported rides, sorts by it and filters for the ones without', async () => {
    showColumns('wahooWorkoutId')
    const { calls, user } = renderWithRelay(
      <ActivitiesPage />,
      () => response([{ ...activity, wahooWorkoutId: 123456789012 }, richActivity]),
      { path: '/activities?from=', routePath: '/activities' },
    )

    const grid = await findActivitiesGrid()
    const header = await columnHeader(grid, 'Sync-ID *')
    expect(await within(grid).findByText('123456789012')).toBeInTheDocument()
    expect(within(grid).getByText('—')).toBeInTheDocument()

    await user.click(within(header).getByText('Sync-ID *'))
    await waitFor(() =>
      expect(calls('ActivitiesTablePageQuery').at(-1)).toMatchObject({
        order: [{ wahooWorkoutId: 'ASC' }, { id: 'DESC' }],
      }),
    )

    await user.click(header.querySelector<HTMLElement>('.ag-header-cell-filter-button')!)
    await user.click(await screen.findByRole('combobox', { name: 'Filtering operator' }))
    expect(screen.queryByRole('option', { name: 'Grösser als' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('option', { name: 'Leer' }))
    await waitFor(() =>
      expect(calls('ActivitiesTablePageQuery').at(-1)).toMatchObject({
        where: { wahooWorkoutId: { eq: null } },
      }),
    )
  })

  it('filters the duration as typed h:mm:ss and sends seconds', async () => {
    showColumns('time')
    const { calls, user, router } = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities?from=',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    const header = await columnHeader(grid, 'Dauer')
    await user.click(header.querySelector<HTMLElement>('.ag-header-cell-filter-button')!)
    await user.click(await screen.findByRole('combobox', { name: 'Filtering operator' }))
    await user.click(await screen.findByRole('option', { name: 'Grösser als' }))
    const filter = document.querySelector<HTMLElement>('.ag-filter')!
    await user.type(within(filter).getAllByRole('textbox')[0], '1:30:30{Enter}')

    await waitFor(() =>
      expect(calls('ActivitiesTablePageQuery').at(-1)).toMatchObject({
        where: { time: { gt: 5430 } },
      }),
    )
    expect(router.state.location.search).toContain('5430')
  })

  it('lists the activity types in the type filter and filters by the selection', async () => {
    showColumns('type')
    const { calls, user, router } = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities?from=',
      routePath: '/activities',
    })

    const grid = await findActivitiesGrid()
    const header = await columnHeader(grid, 'Typ')
    const filterButton = header.querySelector<HTMLElement>('.ag-header-cell-filter-button')
    expect(filterButton).not.toBeNull()
    await user.click(filterButton!)

    const group = await screen.findByRole('group', { name: 'Aktivitätstyp' })
    expect(screen.queryByText('Keine Treffer.')).not.toBeInTheDocument()
    for (const label of ['Strasse', 'Mountainbike', 'Gravel', 'Indoor']) {
      expect(within(group).getByRole('checkbox', { name: label })).toBeChecked()
    }

    const loaded = calls('ActivitiesTablePageQuery').length
    await user.click(within(group).getByRole('checkbox', { name: 'Indoor' }))
    await waitFor(() =>
      expect(calls('ActivitiesTablePageQuery').at(-1)).toMatchObject({
        where: { type: { id: { in: ['type-road', 'type-mountain', 'type-gravel'] } } },
      }),
    )
    expect(router.state.location.search).toBe(
      '?type=type-road&type=type-mountain&type=type-gravel&from=',
    )
    await act(() => new Promise((resolve) => setTimeout(resolve, 1000)))
    expect(calls('ActivitiesTablePageQuery')).toHaveLength(loaded + 1)

    await user.click(screen.getByRole('button', { name: 'Auswahl löschen' }))
    await waitFor(() => expect(router.state.location.search).toBe('?from='))
    await waitFor(() =>
      expect(calls('ActivitiesTablePageQuery').at(-1)).toMatchObject({ where: null }),
    )
  })

  it('shows the total number of matching activities across pages', async () => {
    renderWithRelay(
      <ActivitiesPage />,
      () => {
        const result = response([activity, richActivity])
        return {
          data: { ...result.data, activities: { ...result.data.activities, totalCount: 42 } },
        }
      },
      { path: '/activities', routePath: '/activities' },
    )

    expect(await screen.findByText('42 Aktivitäten')).toBeInTheDocument()
  })

  it('writes the description search to the URL and sends it to the server', async () => {
    const { calls, router, user } = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities?from=',
      routePath: '/activities',
    })

    await typeQuickFilter(user, 'See')
    await waitFor(() => expect(router.state.location.search).toBe('?q=See&from='))
    await waitFor(() =>
      expect(calls('ActivitiesTablePageQuery').at(-1)).toMatchObject({
        where: { or: [{ name: { contains: 'See' } }, { description: { contains: 'See' } }] },
      }),
    )
  })

  it('brings back the filters after the page was left and opened again', async () => {
    const first = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities?q=See&from=2026-01-01',
      routePath: '/activities',
    })
    await screen.findByRole('button', { name: /^Filter( \d+)?$/ })
    await waitFor(() => expect(localStorage.getItem('athlify.activities.search.v1')).not.toBeNull())
    first.unmount()

    const second = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities',
      routePath: '/activities',
    })

    expect(await screen.findByRole('textbox', { name: 'Schnellfilter' })).toHaveValue('See')
    await new Promise((resolve) => setTimeout(resolve, 500))
    expect(second.router.state.location.search).toContain('q=See')
    expect(localStorage.getItem('athlify.activities.search.v1')).toContain('q=See')
  })

  it('keeps the filters when the user navigates to another page and back', async () => {
    const { router } = renderWithRelay(<ActivitiesPage />, () => response(), {
      path: '/activities',
      routePath: '/activities',
      otherRoutes: [{ path: '/other', element: <p>Andere Seite</p> }],
    })
    await typeQuickFilter(userEvent.setup(), 'See')
    await waitFor(() => expect(router.state.location.search).toBe('?q=See'))

    await waitFor(() => expect(localStorage.getItem('athlify.activities.search.v1')).toBe('q=See'))
    await act(() => router.navigate('/other'))
    expect(localStorage.getItem('athlify.activities.search.v1')).toBe('q=See')
    await screen.findByText('Andere Seite')
    await act(() => router.navigate('/activities'))

    expect(await screen.findByRole('textbox', { name: 'Schnellfilter' })).toHaveValue('See')
    await new Promise((resolve) => setTimeout(resolve, 500))
    expect(router.state.location.search).toBe('?q=See')
  })
})
