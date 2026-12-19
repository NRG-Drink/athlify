import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BodyStatsPage } from '../../../features/body-stats/BodyStatsPage'
import { dayEndIso, dayStartIso } from '../../../features/body-stats/BodyStatsGridQuery'
import {
  BODY_STATS_COLUMN_STORAGE_KEY,
  parseBodyStatsColumnState,
} from '../../../features/body-stats/BodyStatsGridState'
import { BODY_STATS_PREFERENCES_STORAGE_KEY } from '../../../features/body-stats/bodyStatsPreferences'
import { formatDateTime } from '../../../lib/dates'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { createSavedViewsServer, type ServerSavedView } from '../../utils/savedViews'

const GRID = 'BodyStatsGridPageQuery'
const UPDATE = 'useBodyStatsMutationsUpdateMutation'
const DELETE = 'useBodyStatsMutationsDeleteMutation'

const entry = (id: string, date: string, weight: number, comment: string | null = null) => ({
  id,
  date,
  weight,
  bodyFatPercentage: 15.2,
  musclePercentage: 40.3,
  waterPercentage: 60.1,
  boneMass: 3.2,
  comment,
})

const newest = entry('bs-a', '2026-10-02T08:00:00Z', 70.5, 'Locker')
const older = entry('bs-b', '2026-10-01T08:00:00Z', 71)

const gridPage = (nodes: ReturnType<typeof entry>[]) => ({
  data: {
    bodyStats: {
      totalCount: nodes.length,
      nodes,
      pageInfo: { endCursor: null, hasNextPage: false },
    },
  },
})

type Handler = (operation: string, variables: unknown) => unknown

const page = (
  handler: Handler = () => undefined,
  path = '/body-stats',
  rows = [newest, older],
  initialViews: ServerSavedView[] = [],
) => {
  const savedViews = createSavedViewsServer(initialViews)
  const rendered = renderWithRelay(
    <BodyStatsPage />,
    (operation, variables) => {
      if (operation === GRID) return gridPage(rows)
      if (operation === 'useBodyStatsOverviewQuery') {
        return { data: { bodyStats: { totalCount: rows.length, nodes: rows.slice(0, 1) } } }
      }
      if (operation === 'BodyStatsChartPageQuery') return gridPage(rows)
      if (operation === 'useBodyStatsChartMetricsQuery') {
        return { data: { me: { id: 'u-1', bodyStatsChartMetrics: [] } } }
      }
      if (operation === 'useBodyStatsChartMetricsMutation') {
        const { input } = variables as { input: { bodyStatsChartMetrics: string[] } }
        return { data: { updateMe: { id: 'u-1', ...input } } }
      }
      return handler(operation, variables) ?? savedViews.handle(operation, variables)
    },
    { path, routePath: '/body-stats' },
  )
  return { ...rendered, savedViews }
}

const waitForRows = () => screen.findByText(formatDateTime(new Date(newest.date)))

const weightCell = async () => {
  await waitForRows()
  return document.querySelector('[role="gridcell"][col-id="weight"]') as HTMLElement
}

beforeEach(() => {
  mockGridViewport()
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1800)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1800)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 1800,
    height: 480,
    top: 0,
    left: 0,
    bottom: 480,
    right: 1800,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.removeItem(BODY_STATS_COLUMN_STORAGE_KEY)
  localStorage.removeItem(BODY_STATS_PREFERENCES_STORAGE_KEY)
})

describe('BodyStatsPage grid', () => {
  it('shows the measurements newest first and asks the server for that order', async () => {
    const { calls } = page()

    expect(await screen.findByText(formatDateTime(new Date(newest.date)))).toBeInTheDocument()
    expect(screen.getByText(formatDateTime(new Date(older.date)))).toBeInTheDocument()
    expect(calls(GRID)[0]).toMatchObject({ order: [{ date: 'DESC' }, { id: 'DESC' }], where: null })
    expect(await screen.findByText('2 Messungen')).toBeInTheDocument()
  })

  it('shows the chart period of each measurement in its own column', async () => {
    page()
    await waitForRows()

    expect(
      await screen.findByText('Zeitraum', { selector: 'span[tabindex="0"]' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/^\d\d\.\d\d\.\d{4}, \d\d:00–\d\d:00$/)).toHaveLength(2)
  })

  it('explains a column on its header and names a row action on hover', async () => {
    const { user } = page()
    await waitForRows()

    await user.hover(await screen.findByText('Gewicht (kg)', { selector: 'span[tabindex="0"]' }))
    expect(await screen.findByText('Dein Körpergewicht in Kilogramm.')).toBeInTheDocument()

    await user.hover(screen.getAllByRole('button', { name: 'Messung löschen' })[0])
    await waitFor(() =>
      expect(
        document.querySelector('[data-scope="tooltip"][data-part="content"]'),
      ).toHaveTextContent('Messung löschen'),
    )
  })

  it('restores URL filters and sorting, and keeps the chart in step with them', async () => {
    const query = new URLSearchParams({
      q: 'easy',
      tableFrom: '2026-01-01',
      gridFilters: JSON.stringify({ weight: { filter: 70, type: 'greaterThan' } }),
      gridSort: JSON.stringify([{ colId: 'weight', sort: 'desc' }]),
    })
    const { calls } = page(undefined, `/body-stats?${query.toString()}`)

    await waitFor(() => {
      expect(calls(GRID)).toContainEqual(
        expect.objectContaining({
          order: [{ weight: 'DESC' }, { id: 'DESC' }],
          where: {
            and: [
              {
                and: [
                  { date: { gte: dayStartIso('2026-01-01') } },
                  { comment: { contains: 'easy' } },
                ],
              },
              { weight: { gt: 70 } },
            ],
          },
        }),
      )
      expect(calls('BodyStatsChartPageQuery')).toContainEqual(
        expect.objectContaining({
          where: {
            and: [
              {
                and: [
                  { date: { gte: dayStartIso('2026-01-01') } },
                  { comment: { contains: 'easy' } },
                ],
              },
              { weight: { gt: 70 } },
            ],
          },
        }),
      )
    })
  })

  it('applies the to-date as the end of that day', async () => {
    const { calls } = page(undefined, '/body-stats?tableTo=2026-10-01')

    await waitFor(() => {
      expect(calls(GRID)).toContainEqual(
        expect.objectContaining({ where: { date: { lte: dayEndIso('2026-10-01') } } }),
      )
    })
  })

  it('stores the chart selection in a saved view and shows it again when the view is applied', async () => {
    const { user, router, savedViews } = page()
    await waitForRows()

    await user.click(await screen.findByRole('button', { name: 'Messwerte (1)' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Körperfett' }))
    await user.click(
      within(screen.getByRole('group', { name: 'Diagrammtyp von Gewicht' })).getByRole('button', {
        name: 'Balken',
      }),
    )
    await user.keyboard('{Escape}')
    await screen.findByRole('button', { name: 'Messwerte (2)' })
    const grouping = within(screen.getByRole('group', { name: 'Gruppierung' }))
    await user.click(grouping.getByRole('button', { name: 'Monat' }))
    expect(grouping.getByRole('button', { name: 'Monat' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const createDialog = await screen.findByRole('dialog', { name: 'Neue Ansicht anlegen' })
    await user.type(
      within(createDialog).getByRole('textbox', { name: 'Name der Ansicht' }),
      'Körper',
    )
    await user.click(within(createDialog).getByRole('button', { name: 'Anlegen' }))

    await waitFor(() => expect(savedViews.of('BODY_STATS')).toHaveLength(1))
    const saved = savedViews.of('BODY_STATS')[0]!
    expect(saved.data).toMatchObject({
      extra: {
        metrics: ['weight', 'bodyFatPercentage'],
        kinds: { 'body.weight': 'bar' },
        grouping: 'month',
      },
    })

    await user.click(await screen.findByRole('button', { name: 'Messwerte (2)' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Körperfett' }))
    await user.keyboard('{Escape}')
    await screen.findByRole('button', { name: 'Messwerte (1)' })
    await user.click(grouping.getByRole('button', { name: 'Automatisch' }))

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Gespeicherte Ansicht auswählen' }),
      saved.id,
    )

    expect(await screen.findByRole('button', { name: 'Messwerte (2)' })).toBeInTheDocument()
    expect(grouping.getByRole('button', { name: 'Monat' })).toHaveAttribute('aria-pressed', 'true')
    expect(router.state.location.search).not.toContain('metric')
    expect(router.state.location.search).not.toContain('chartGrouping')
    expect(
      await screen.findByRole('img', { name: /^Diagramm: Gewicht, Körperfett, / }),
    ).toBeInTheDocument()

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Gespeicherte Ansicht auswählen' }),
      '',
    )

    expect(await screen.findByRole('button', { name: 'Messwerte (1)' })).toBeInTheDocument()
    expect(grouping.getByRole('button', { name: 'Automatisch' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  }, 30000)

  it('still applies a view that was saved without chart selection', async () => {
    const { user, router } = page(
      undefined,
      '/body-stats?metric=boneMass',
      [newest, older],
      [
        {
          id: 'SavedView:old',
          scope: 'BODY_STATS',
          name: 'Alt',
          version: 1,
          data: {
            filters: { quick: 'easy', from: '', to: '', grid: {} },
            sort: [],
            columns: [{ colId: 'weight', width: 100 }],
          },
        },
      ],
    )
    await waitForRows()

    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'Gespeicherte Ansicht auswählen' }),
      'SavedView:old',
    )

    await waitFor(() => {
      expect(new URLSearchParams(router.state.location.search).get('q')).toBe('easy')
    })
    expect(new URLSearchParams(router.state.location.search).get('metric')).toBe('boneMass')
  })

  it('highlights the rows of the hovered measurement period and clears it again', async () => {
    const { user } = page()
    await waitForRows()
    const rowOf = (id: string) => document.querySelector(`.ag-row[row-id="${id}"]`)!
    const cell = await weightCell()

    await user.hover(cell)

    await waitFor(() => expect(rowOf('bs-a')).toHaveClass('dashboard-row-active'))
    expect(rowOf('bs-b')).not.toHaveClass('dashboard-row-active')

    await user.unhover(cell)
    await user.hover(document.body)

    await waitFor(() => expect(rowOf('bs-a')).not.toHaveClass('dashboard-row-active'))
  })

  it('saves, applies and deletes a view, and persists column visibility', async () => {
    const { user, router, savedViews } = page(undefined, '/body-stats?q=easy')
    await waitForRows()

    await user.click(screen.getByRole('button', { name: 'Spalten' }))
    const noteColumn = await screen.findByRole('checkbox', { name: 'Notiz' })
    expect(noteColumn).toBeChecked()
    await user.click(noteColumn)
    await waitFor(() => {
      expect(
        parseBodyStatsColumnState(localStorage.getItem(BODY_STATS_COLUMN_STORAGE_KEY)).find(
          ({ colId }) => colId === 'comment',
        )?.hide,
      ).toBe(true)
    })

    await user.click(screen.getByRole('button', { name: 'Neu' }))
    const createDialog = await screen.findByRole('dialog', { name: 'Neue Ansicht anlegen' })
    await user.type(
      within(createDialog).getByRole('textbox', { name: 'Name der Ansicht' }),
      'Locker',
    )
    await user.click(within(createDialog).getByRole('button', { name: 'Anlegen' }))

    await waitFor(() => expect(savedViews.of('BODY_STATS')).toHaveLength(1))
    const saved = savedViews.of('BODY_STATS')
    expect(saved[0]).toMatchObject({ name: 'Locker', data: { filters: { quick: 'easy' } } })
    const savedColumns = (saved[0]?.data as { columns: { colId: string; hide?: boolean }[] })
      .columns
    expect(savedColumns.find(({ colId }) => colId === 'comment')?.hide).toBe(true)

    await user.clear(screen.getByRole('textbox', { name: 'Schnellfilter' }))
    await user.type(screen.getByRole('textbox', { name: 'Schnellfilter' }), 'hard')
    await waitFor(() => {
      expect(new URLSearchParams(router.state.location.search).get('q')).toBe('hard')
    })

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Gespeicherte Ansicht auswählen' }),
      saved[0]!.id,
    )
    await waitFor(() => {
      expect(new URLSearchParams(router.state.location.search).get('q')).toBe('easy')
      expect(screen.getByRole('button', { name: 'Löschen' })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: 'Löschen' }))
    const deleteDialog = await screen.findByRole('alertdialog')
    await user.click(within(deleteDialog).getByRole('button', { name: 'Löschen' }))
    await waitFor(() => expect(savedViews.of('BODY_STATS')).toEqual([]))
  }, 30000)

  it('offers the hidden ID column in the column picker', async () => {
    const { user } = page()
    await waitForRows()

    await user.click(screen.getByRole('button', { name: 'Spalten' }))
    const idColumn = await screen.findByRole('checkbox', { name: 'ID' })
    expect(idColumn).not.toBeChecked()
    await user.click(idColumn)

    await waitFor(() => {
      expect(
        parseBodyStatsColumnState(localStorage.getItem(BODY_STATS_COLUMN_STORAGE_KEY)).find(
          ({ colId }) => colId === 'id',
        )?.hide,
      ).toBe(false)
    })
  }, 20000)

  it('sets the from-date to the start of the year', async () => {
    const { user, router } = page()
    await waitForRows()

    await user.click(screen.getByRole('button', { name: 'Seit Jahresbeginn' }))

    await waitFor(() => {
      expect(new URLSearchParams(router.state.location.search).get('tableFrom')).toBe(
        `${new Date().getFullYear()}-01-01`,
      )
    })
  })

  it('saves an edited cell and reloads the rows', async () => {
    const { user, calls } = page((operation) =>
      operation === UPDATE ? { data: { updateBodyStats: { ...newest, weight: 69.5 } } } : undefined,
    )

    await user.dblClick(await weightCell())
    const editor = await screen.findByDisplayValue('70.5')
    await user.clear(editor)
    await user.type(editor, '69,5{Enter}')

    await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
    expect(calls(UPDATE)[0]).toMatchObject({
      id: 'bs-a',
      input: { weight: 69.5, comment: 'Locker', boneMass: 3.2 },
    })
    expect(await screen.findByText('Messung aktualisiert.')).toBeInTheDocument()
    await waitFor(() => expect(calls(GRID).length).toBeGreaterThan(1))
  }, 20000)

  it('rejects an invalid edit without a request and restores the value', async () => {
    const { user, calls } = page()

    await user.dblClick(await weightCell())
    const editor = await screen.findByDisplayValue('70.5')
    await user.clear(editor)
    await user.type(editor, '0{Enter}')

    expect(await screen.findByText('Bitte einen Wert grösser als 0 eingeben.')).toBeInTheDocument()
    expect(calls(UPDATE)).toHaveLength(0)
    await waitFor(() =>
      expect(document.querySelector('[role="gridcell"][col-id="weight"]')).toHaveTextContent(
        '70.5',
      ),
    )
  }, 20000)

  it('keeps the old value when the server rejects an edit', async () => {
    const { user, calls } = page((operation) =>
      operation === UPDATE ? { data: null, errors: [{ message: 'boom' }] } : undefined,
    )

    await user.dblClick(await weightCell())
    const editor = await screen.findByDisplayValue('70.5')
    await user.clear(editor)
    await user.type(editor, '69{Enter}')

    expect(
      await screen.findByText('Speichern fehlgeschlagen. Bitte versuche es nochmals.'),
    ).toBeInTheDocument()
    expect(calls(UPDATE)).toHaveLength(1)
    await waitFor(() =>
      expect(document.querySelector('[role="gridcell"][col-id="weight"]')).toHaveTextContent(
        '70.5',
      ),
    )
  }, 20000)

  it('asks before deleting, then deletes and reloads the rows', async () => {
    const { user, calls } = page((operation) =>
      operation === DELETE ? { data: { deleteBodyStats: 'bs-a' } } : undefined,
    )
    await waitForRows()

    await user.click(screen.getAllByRole('button', { name: 'Messung löschen' })[0]!)
    const confirm = await screen.findByRole('alertdialog', { name: 'Messung löschen?' })
    expect(confirm).toHaveTextContent('70.5')
    await user.click(within(confirm).getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(calls(DELETE)).toHaveLength(0)

    await user.click(screen.getAllByRole('button', { name: 'Messung löschen' })[0]!)
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Löschen' }),
    )

    await waitFor(() => expect(calls(DELETE)).toEqual([{ id: 'bs-a' }]))
    expect(await screen.findByText('Messung gelöscht.')).toBeInTheDocument()
    await waitFor(() => expect(calls(GRID).length).toBeGreaterThan(1))
  }, 20000)

  it('pins a newly created measurement and reloads the rows', async () => {
    const created = entry('bs-new', '2026-10-03T10:00:00Z', 70.5)
    const { user, calls } = page((operation) =>
      operation === 'useBodyStatsMutationsAddMutation'
        ? { data: { addBodyStats: created } }
        : undefined,
    )
    await waitForRows()
    const loadsBefore = calls(GRID).length

    await user.click(screen.getByRole('button', { name: 'Messung erfassen' }))

    const unpin = await screen.findAllByRole('button', { name: 'Anheftung lösen' })
    expect(unpin.length).toBeGreaterThan(0)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(calls(GRID).length).toBeGreaterThan(loadsBefore))
  }, 20000)

  it('pins a row to the top and unpins it again', async () => {
    const { user } = page()
    await waitForRows()

    await user.click(screen.getAllByRole('button', { name: 'Messung anheften' })[1]!)

    const unpin = await screen.findAllByRole('button', { name: 'Anheftung lösen' })
    expect(unpin[0]).toHaveAttribute('aria-pressed', 'true')
    await user.click(unpin[0]!)
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Anheftung lösen' })).not.toBeInTheDocument()
    })
  }, 20000)
})
