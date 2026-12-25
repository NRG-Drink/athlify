import { act, screen, waitFor, within } from '@testing-library/react'
import i18n from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_FROM } from '../../../lib/period'
import { BodyStatsPage } from '../../../features/body-stats/BodyStatsPage'
import { BODY_STATS_PREFERENCES_STORAGE_KEY } from '../../../features/body-stats/bodyStatsPreferences'
import { dayStartIso } from '../../../features/body-stats/BodyStatsGridQuery'
import { mockGridViewport } from '../../utils/gridViewport'
import { graphqlError, renderWithRelay } from '../../utils/relay'
import { openChip } from '../../utils/viewBar'

const QUERY = 'useBodyStatsOverviewQuery'
const CHART = 'BodyStatsChartPageQuery'
const ADD = 'useBodyStatsMutationsAddMutation'
const GRID = 'BodyStatsGridPageQuery'
const STORED = 'useBodyStatsChartMetricsQuery'
const STORE = 'useBodyStatsChartMetricsMutation'

interface Entry {
  id: string
  date: string
  weight: number
  bodyFatPercentage: number
  musclePercentage: number
  waterPercentage: number
  boneMass: number
  comment: string | null
}

const entry = (
  id: string,
  date: string,
  weight: number,
  comment: Entry['comment'] = null,
): Entry => ({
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
const middle = entry('bs-b', '2026-10-01T08:00:00Z', 71)
const oldest = entry('bs-c', '2026-09-30T08:00:00Z', 71.2)
const longAgo = entry('bs-d', '2026-03-01T08:00:00Z', 74)

// The server order is deliberately not chronological: the page must not depend on it.
const seed = [oldest, newest, longAgo, middle]

type Handler = Parameters<typeof renderWithRelay>[1]

const newestFirstRows = (entries: Entry[]) =>
  [...entries].sort((left, right) => right.date.localeCompare(left.date))

const gridPage = (entries: Entry[]) => ({
  data: {
    bodyStats: {
      totalCount: entries.length,
      nodes: newestFirstRows(entries),
      pageInfo: { endCursor: null, hasNextPage: false },
    },
  },
})

/** The chart metrics the mocked account has stored; they outlive a page, like the database does. */
let storedMetrics: string[] = []

/** The grid asks for its rows in its own query; by default the mocked server answers with the seed. */
const page = (
  handler: Handler,
  path = '/body-stats',
  gridRows: Entry[] = seed,
  chartHandler: Handler = () => chartPage(gridRows),
) =>
  renderWithRelay(
    <BodyStatsPage />,
    (operation, variables) => {
      if (operation === GRID) return gridPage(gridRows)
      if (operation === CHART) return chartHandler(operation, variables)
      if (operation === STORED) {
        return { data: { me: { id: 'u-1', bodyStatsChartMetrics: storedMetrics } } }
      }
      if (operation === STORE) {
        const { input } = variables as { input: { bodyStatsChartMetrics: string[] } }
        storedMetrics = input.bodyStatsChartMetrics
        return { data: { updateMe: { id: 'u-1', bodyStatsChartMetrics: storedMetrics } } }
      }
      return handler(operation, variables)
    },
    { path, routePath: '/body-stats' },
  )

const overview = (entries: Entry[]) => ({
  data: { bodyStats: { totalCount: entries.length, nodes: newestFirstRows(entries).slice(0, 1) } },
})

const chartPage = (entries: Entry[]) => ({
  data: {
    bodyStats: {
      nodes: [...entries].sort((left, right) => left.date.localeCompare(right.date)),
      pageInfo: { endCursor: null, hasNextPage: false },
    },
  },
})

/** The overview and the chart each ask for their own data; by default both answer with the seed. */
const okQuery = (entries: Entry[] = seed) => overview(entries)

/** The `@include` variables that ask for these measurements and no other. */
const only = (...asked: string[]) =>
  Object.fromEntries(
    ['weight', 'bodyFat', 'muscle', 'water', 'bone'].map((field) => [field, asked.includes(field)]),
  )

const metricsButton = (count: number) =>
  screen.findByRole('button', { name: `Messwerte (${count})` })

const chart = (name: RegExp) => screen.findByRole('img', { name })

beforeEach(() => {
  mockGridViewport()
  // Only Date is faked, so periods are deterministic while timers keep working.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 9, 3, 12, 0))
  storedMetrics = []
})

afterEach(() => {
  localStorage.removeItem(BODY_STATS_PREFERENCES_STORAGE_KEY)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('BodyStatsPage', () => {
  describe('overview', () => {
    it('draws the weight by default with a text summary of the diagram', async () => {
      page(() => okQuery())

      expect(await chart(/Diagramm: Gewicht, 4 Messungen von .* bis /)).toBeInTheDocument()
      expect(await metricsButton(1)).toBeInTheDocument()
    })

    it('loads the overview once and the chart with the same filters as the table', async () => {
      const { calls } = page(() => okQuery())
      await screen.findByRole('img', { name: /4 Messungen/ })

      expect(calls(QUERY)).toHaveLength(1)
      expect(calls(CHART)).toEqual([
        {
          first: 200,
          after: null,
          where: { date: { gte: dayStartIso(DEFAULT_FROM) } },
          ...only('weight'),
        },
      ])
    })

    it('asks only for the measurements in the chart, and asks again for a further one', async () => {
      const { user, calls } = page(() => okQuery())
      await chart(/^Diagramm: Gewicht, /)
      expect(calls(CHART)).toEqual([expect.objectContaining(only('weight'))])

      await user.click(await metricsButton(1))
      await user.click(await screen.findByRole('checkbox', { name: 'Knochenmasse' }))

      await waitFor(() => expect(calls(CHART).at(-1)).toMatchObject(only('weight', 'bone')))
      expect(await chart(/^Diagramm: Gewicht, Knochenmasse, /)).toBeInTheDocument()

      // Fewer measurements are already there, so nothing loads again.
      await user.click(screen.getByRole('checkbox', { name: 'Knochenmasse' }))
      expect(await chart(/^Diagramm: Gewicht, (?!Knochenmasse)/)).toBeInTheDocument()
      expect(calls(CHART)).toHaveLength(2)
    })

    it('loads again when a measurement is deselected after a load failed', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const { user } = page(
        () => okQuery(),
        '/body-stats',
        seed,
        (_operation, variables) =>
          (variables as { bone: boolean }).bone ? graphqlError('UNEXPECTED') : chartPage(seed),
      )
      await chart(/^Diagramm: Gewicht, /)

      await user.click(await metricsButton(1))
      await user.click(await screen.findByRole('checkbox', { name: 'Knochenmasse' }))
      await waitFor(() => expect(screen.queryByRole('img', { name: /^Diagramm: / })).toBeNull())
      await user.click(screen.getByRole('checkbox', { name: 'Knochenmasse' }))

      expect(await chart(/^Diagramm: Gewicht, /)).toBeInTheDocument()
    })

    it('keeps loading pages until the whole history is in the chart', async () => {
      const { calls } = page(
        () => okQuery(),
        '/body-stats',
        seed,
        (_operation, variables) => {
          const { after } = variables as { after: string | null }
          return after
            ? {
                data: {
                  bodyStats: {
                    nodes: [newest, middle],
                    pageInfo: { endCursor: null, hasNextPage: false },
                  },
                },
              }
            : {
                data: {
                  bodyStats: {
                    nodes: [longAgo, oldest],
                    pageInfo: { endCursor: 'bs-c', hasNextPage: true },
                  },
                },
              }
        },
      )

      expect(await screen.findByRole('img', { name: /4 Messungen/ })).toBeInTheDocument()
      expect(calls(CHART).map(({ after }) => after)).toEqual([null, 'bs-c'])
    })

    it('tells the user when the chart fails and loads it again on retry', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      let attempt = 0
      const { user, calls } = page(
        () => okQuery(),
        '/body-stats',
        seed,
        () => {
          attempt += 1
          return attempt === 1 ? Promise.reject(new Error('offline')) : chartPage(seed)
        },
      )

      const message = await screen.findByText('Body-Stats konnten nicht geladen werden.')
      const alert = message.closest<HTMLElement>('[role="alert"]')!
      expect(screen.getByRole('grid')).toBeInTheDocument()

      await user.click(within(alert).getByRole('button', { name: 'Erneut versuchen' }))

      expect(await screen.findByRole('img', { name: /4 Messungen/ })).toBeInTheDocument()
      expect(calls(CHART)).toHaveLength(2)
    })

    it('shows several measurements in one diagram and keeps them in the account', async () => {
      const { user, router } = page(() => okQuery())
      await chart(/^Diagramm: Gewicht, /)

      await user.click(await metricsButton(1))
      await user.click(await screen.findByRole('checkbox', { name: 'Körperfett' }))
      await user.click(screen.getByRole('checkbox', { name: 'Knochenmasse' }))

      expect(await chart(/^Diagramm: Gewicht, Körperfett, Knochenmasse, /)).toBeInTheDocument()
      expect(router.state.location.search).not.toContain('metric')
      expect(storedMetrics).toEqual(['weight', 'bodyFatPercentage', 'boneMass'])
    })

    it('lets the user override the automatic grouping', async () => {
      const { user } = page(() => okQuery())
      await chart(/^Diagramm: Gewicht, /)
      const group = await screen.findByRole('group', { name: 'Gruppierung' })

      await user.click(within(group).getByRole('button', { name: 'Monat' }))

      expect(await screen.findByRole('heading', { name: 'Diagramm (Monat)' })).toBeInTheDocument()
      expect(within(group).getByRole('button', { name: 'Monat' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )

      await user.click(within(group).getByRole('button', { name: 'Automatisch' }))

      expect(
        await screen.findByRole('heading', { name: /^Diagramm \((Stunde|Tag|Woche)\)$/ }),
      ).toBeInTheDocument()
    })

    it('removes the measurement and grouping of a link once the user chooses others', async () => {
      const { user, router } = page(
        () => okQuery(),
        '/body-stats?metric=boneMass&chartGrouping=day',
      )
      await chart(/^Diagramm: Knochenmasse, /)
      const group = await screen.findByRole('group', { name: 'Gruppierung' })

      await user.click(within(group).getByRole('button', { name: 'Jahr' }))
      await user.click(await metricsButton(1))
      await user.click(await screen.findByRole('checkbox', { name: 'Gewicht' }))

      expect(await chart(/^Diagramm: Gewicht, Knochenmasse, /)).toBeInTheDocument()
      expect(await screen.findByRole('heading', { name: 'Diagramm (Jahr)' })).toBeInTheDocument()
      expect(router.state.location.search).toBe('')
    })

    it('does not bring back the measurement of an earlier link from the remembered filters', async () => {
      localStorage.setItem('athlify.bodyStats.search.v1', 'metric=boneMass&q=easy')
      const { router } = page(() => okQuery())

      expect(await chart(/^Diagramm: Gewicht, /)).toBeInTheDocument()
      expect(router.state.location.search).toBe('?q=easy')
    })

    it('restores the grouping from the URL', async () => {
      page(() => okQuery(), '/body-stats?chartGrouping=year')

      expect(await screen.findByRole('heading', { name: 'Diagramm (Jahr)' })).toBeInTheDocument()
    })

    it('always keeps one measurement selected', async () => {
      const { user } = page(() => okQuery())
      await chart(/^Diagramm: Gewicht, /)

      await user.click(await metricsButton(1))

      expect(await screen.findByRole('checkbox', { name: 'Gewicht' })).toBeDisabled()
    })

    it('lets the user deselect a measurement again', async () => {
      storedMetrics = ['weight', 'boneMass']
      const { user } = page(() => okQuery())
      await chart(/^Diagramm: Gewicht, Knochenmasse, /)

      await user.click(await metricsButton(2))
      await user.click(await screen.findByRole('checkbox', { name: 'Knochenmasse' }))

      expect(await chart(/^Diagramm: Gewicht, 4 Messungen/)).toBeInTheDocument()
      expect(storedMetrics).toEqual(['weight'])
    })

    it('restores a list of measurements from the URL', async () => {
      page(() => okQuery(), '/body-stats?metric=boneMass,weight')
      expect(await chart(/^Diagramm: Gewicht, Knochenmasse, /)).toBeInTheDocument()
    })

    it('still opens an old link with a single measurement', async () => {
      page(() => okQuery(), '/body-stats?metric=boneMass')
      expect(await chart(/^Diagramm: Knochenmasse, /)).toBeInTheDocument()
    })

    it('uses the measurements of the account when the URL names none', async () => {
      storedMetrics = ['bodyFatPercentage', 'waterPercentage']
      page(() => okQuery())

      expect(await chart(/^Diagramm: Körperfett, Wasseranteil, /)).toBeInTheDocument()
    })

    it('remembers the selection across visits', async () => {
      const first = page(() => okQuery())
      await first.user.click(await metricsButton(1))
      await first.user.click(await screen.findByRole('checkbox', { name: 'Körperfett' }))
      await chart(/^Diagramm: Gewicht, Körperfett, /)
      first.unmount()

      page(() => okQuery())

      expect(await chart(/^Diagramm: Gewicht, Körperfett, /)).toBeInTheDocument()
    })

    it('prefers the measurements in the URL over the stored ones', async () => {
      storedMetrics = ['bodyFatPercentage']
      page(() => okQuery(), '/body-stats?metric=boneMass')

      expect(await chart(/^Diagramm: Knochenmasse, /)).toBeInTheDocument()
    })

    it('turns the measurement an older version stored in the browser into the selection', async () => {
      localStorage.setItem(
        BODY_STATS_PREFERENCES_STORAGE_KEY,
        JSON.stringify({ metric: 'bodyFatPercentage' }),
      )
      page(() => okQuery())

      expect(await chart(/^Diagramm: Körperfett, /)).toBeInTheDocument()
    })

    it('does not let the old browser value override the stored account selection', async () => {
      storedMetrics = ['boneMass']
      localStorage.setItem(
        BODY_STATS_PREFERENCES_STORAGE_KEY,
        JSON.stringify({ metric: 'bodyFatPercentage' }),
      )
      page(() => okQuery())

      expect(await chart(/^Diagramm: Knochenmasse, /)).toBeInTheDocument()
    })

    it('keeps a measurement chosen before the account selection has arrived', async () => {
      let answer: (response: unknown) => void = () => {}
      const stored = new Promise((resolve) => {
        answer = resolve
      })
      const { user } = renderWithRelay(
        <BodyStatsPage />,
        (operation) => {
          if (operation === GRID) return gridPage(seed)
          if (operation === CHART) return chartPage(seed)
          if (operation === STORED) return stored
          if (operation === STORE) {
            return {
              data: { updateMe: { id: 'u-1', bodyStatsChartMetrics: ['bodyFatPercentage'] } },
            }
          }
          return okQuery()
        },
        { path: '/body-stats', routePath: '/body-stats' },
      )

      await user.click(await metricsButton(0))
      await user.click(await screen.findByRole('checkbox', { name: 'Körperfett' }))
      await act(async () => answer({ data: { me: { id: 'u-1', bodyStatsChartMetrics: [] } } }))

      expect(await chart(/^Diagramm: Körperfett, /)).toBeInTheDocument()
    })

    it('tells the user when the selection could not be saved and keeps showing it', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const { user } = renderWithRelay(
        <BodyStatsPage />,
        (operation) => {
          if (operation === GRID) return gridPage(seed)
          if (operation === CHART) return chartPage(seed)
          if (operation === STORED) {
            return { data: { me: { id: 'u-1', bodyStatsChartMetrics: [] } } }
          }
          if (operation === STORE) return { data: null, errors: [{ message: 'boom' }] }
          return okQuery()
        },
        { path: '/body-stats', routePath: '/body-stats' },
      )
      await chart(/^Diagramm: Gewicht, /)

      await user.click(await metricsButton(1))
      await user.click(await screen.findByRole('checkbox', { name: 'Körperfett' }))

      expect(
        await screen.findByText('Die Auswahl konnte nicht gespeichert werden.'),
      ).toBeInTheDocument()
      expect(await chart(/^Diagramm: Gewicht, Körperfett, /)).toBeInTheDocument()
    })

    it('opens and closes the chart and remembers it', async () => {
      const first = page(() => okQuery())
      await chart(/^Diagramm: Gewicht, /)

      await first.user.click(screen.getByRole('button', { name: /^Diagramm/ }))

      await waitFor(() =>
        expect(
          JSON.parse(localStorage.getItem(BODY_STATS_PREFERENCES_STORAGE_KEY) ?? '{}'),
        ).toMatchObject({ chartOpen: false }),
      )
      expect(screen.queryByRole('img', { name: /^Diagramm: / })).not.toBeInTheDocument()
      first.unmount()

      const second = page(() => okQuery())
      await screen.findByRole('button', { name: /^Diagramm/ })
      expect(screen.queryByRole('img', { name: /^Diagramm: / })).not.toBeInTheDocument()

      await second.user.click(screen.getByRole('button', { name: /^Diagramm/ }))
      expect(await chart(/^Diagramm: Gewicht, /)).toBeInTheDocument()
    })

    it('ignores damaged remembered values', async () => {
      localStorage.setItem(
        BODY_STATS_PREFERENCES_STORAGE_KEY,
        '{"metric":"nonsense","chartOpen":"yes"}',
      )
      page(() => okQuery())

      expect(await screen.findByRole('img', { name: /^Diagramm: Gewicht, / })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Filter Keine' })).toBeVisible()
    })

    it('falls back to weight for an invalid measurement in the URL', async () => {
      page(() => okQuery(), '/body-stats?metric=nonsense')
      expect(await screen.findByRole('img', { name: /^Diagramm: Gewicht, / })).toBeInTheDocument()
    })

    it('shows the measurements of the table filters only', async () => {
      const { calls } = page(() => okQuery(), '/body-stats?tableFrom=2026-09-01')

      await waitFor(() =>
        expect(calls(CHART)).toContainEqual(
          expect.objectContaining({ where: { date: { gte: dayStartIso('2026-09-01') } } }),
        ),
      )
    })

    it('says so when no measurement matches the filters', async () => {
      page(() => okQuery(), '/body-stats?tableFrom=2026-09-01', [])

      expect(
        await screen.findByText('Keine Messungen für die aktuellen Filter.'),
      ).toBeInTheDocument()
      expect(await metricsButton(1)).toBeInTheDocument()
    })

    it('uses the same names for the measurements in chart and column picker', async () => {
      const { user } = page(() => okQuery())
      await screen.findByRole('img', { name: /4 Messungen/ })
      const names = ['Gewicht', 'Körperfett', 'Muskelanteil', 'Wasseranteil', 'Knochenmasse']

      await user.click(await metricsButton(1))
      for (const name of names) {
        expect(await screen.findByRole('checkbox', { name })).toBeInTheDocument()
      }
      await user.keyboard('{Escape}')

      await openChip(user, 'Darstellung')
      for (const name of names) {
        expect(await screen.findByRole('checkbox', { name })).toBeInTheDocument()
      }
    })

    it('labels the chart again after a language switch', async () => {
      page(() => okQuery())
      await chart(/^Diagramm: Gewicht, /)

      await act(() => i18n.changeLanguage('en'))

      expect(await chart(/^Chart: Weight, 4 measurements from /)).toBeInTheDocument()
    })
  })

  describe('states', () => {
    it('shows filters, chart and table without waiting for the overview', async () => {
      page((operation) => (operation === QUERY ? new Promise(() => {}) : undefined))

      expect(await screen.findByRole('img', { name: /^Diagramm: Gewicht, / })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Filter Keine' })).toBeVisible()
      expect(await screen.findByRole('grid')).toBeInTheDocument()
      expect(screen.queryByText('Noch keine Messungen')).not.toBeInTheDocument()
    })

    it('offers the first measurement inside the empty grid', async () => {
      const { user, calls } = page(
        (operation) =>
          operation === ADD
            ? { data: { addBodyStats: entry('bs-new', '2026-10-03T10:00:00Z', 1) } }
            : okQuery([]),
        '/body-stats',
        [],
      )

      expect(await screen.findByText('Noch keine Messungen')).toBeInTheDocument()
      expect(screen.getByRole('grid')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Filter Keine' })).toBeVisible()

      await user.click(screen.getByRole('button', { name: 'Erste Messung erfassen' }))
      await waitFor(() => expect(calls(ADD)).toHaveLength(1))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('tells the user when the overview fails and keeps the page', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      page((operation) => (operation === QUERY ? Promise.reject(new Error('offline')) : undefined))

      expect(
        await screen.findByText('Body-Stats konnten nicht geladen werden.'),
      ).toBeInTheDocument()
      expect(await screen.findByRole('img', { name: /^Diagramm: Gewicht, / })).toBeInTheDocument()
    })
  })

  describe('adding', () => {
    const added = entry('bs-new', '2026-10-03T10:00:00Z', 70.5)

    it('creates a measurement at once from the latest values, without a form', async () => {
      const { user, calls } = page((operation) =>
        operation === ADD ? { data: { addBodyStats: added } } : okQuery(),
      )
      await screen.findByRole('grid')
      await user.click(await screen.findByRole('button', { name: 'Messung erfassen' }))

      await waitFor(() => expect(calls(ADD)).toHaveLength(1))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(calls(ADD)).toEqual([
        {
          input: {
            date: new Date(2026, 9, 3, 12, 0).toISOString(),
            weight: 70.5,
            bodyFatPercentage: 15.2,
            musclePercentage: 40.3,
            waterPercentage: 60.1,
            boneMass: 3.2,
            comment: null,
          },
        },
      ])
      expect(await screen.findByText('Messung gespeichert.')).toBeInTheDocument()
      await waitFor(() => expect(calls(QUERY)).toHaveLength(2))
      await waitFor(() => expect(calls(CHART)).toHaveLength(2))
    })

    it('creates a first measurement with valid placeholders from the empty state', async () => {
      const { user, calls } = page(
        (operation) => (operation === ADD ? { data: { addBodyStats: added } } : okQuery([])),
        '/body-stats',
        [],
      )
      await user.click(await screen.findByRole('button', { name: 'Erste Messung erfassen' }))

      await waitFor(() => expect(calls(ADD)).toHaveLength(1))
      expect(calls(ADD)[0]).toMatchObject({
        input: {
          weight: 1,
          bodyFatPercentage: 0,
          musclePercentage: 0,
          waterPercentage: 0,
          boneMass: 1,
          comment: null,
        },
      })
    })

    it('tells the user when saving fails', async () => {
      const { user, calls } = page((operation) =>
        operation === ADD ? { data: null, errors: [{ message: 'boom' }] } : okQuery(),
      )
      await user.click(await screen.findByRole('button', { name: 'Messung erfassen' }))

      expect(
        await screen.findByText('Speichern fehlgeschlagen. Bitte versuche es nochmals.'),
      ).toBeInTheDocument()
      expect(calls(ADD)).toHaveLength(1)
    })

    it('sends one request when the button is pressed twice', async () => {
      let finish: (value: unknown) => void = () => {}
      const pending = new Promise((resolve) => {
        finish = resolve
      })
      const { user, calls } = page((operation) =>
        operation === ADD ? (pending as never) : okQuery(),
      )
      const button = await screen.findByRole('button', { name: 'Messung erfassen' })

      await user.click(button)
      await user.click(button)

      expect(calls(ADD)).toHaveLength(1)
      await act(async () => finish({ data: { addBodyStats: added } }))
    })
  })
})
