import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect } from 'vitest'
import { ACTIVE_BUCKET_CLASS } from '../../components/TrendChart'
import { activityTypes } from './activityTypes'
import type { createSavedViewsServer } from './savedViews'

export const ACTIVITIES = 'useDashboardDataActivitiesQuery'
export const BODY_STATS = 'useDashboardDataBodyStatsQuery'
export const EVENTS = 'useDashboardDataEventsQuery'
export const OPTIONS = 'useDashboardFilterOptionsQuery'

export const noMore = { endCursor: null, hasNextPage: false }

export const activity = (date: string, distance: number, tss: number | null) => ({
  date,
  time: 3600,
  distance,
  elevationGain: 100,
  tss,
})

export const body = (date: string, weight: number) => ({
  date,
  weight,
  bodyFatPercentage: 15,
  musclePercentage: 40,
  waterPercentage: 60,
  boneMass: 3,
})

export const isWarmUp = (variables: unknown) =>
  JSON.stringify(variables).includes('"tss":{"neq":null}')

export const cell = (grid: HTMLElement, rowId: string, column: string) =>
  grid.querySelector(`[row-id="${rowId}"] [col-id="${column}"]`)

export const path = '/?from=2026-11-01&to=2026-11-30&group=week'

export const twoCharts = JSON.stringify({
  charts: [
    { id: 'a', metrics: ['track.distance'] },
    { id: 'b', metrics: ['fitness.ctl'] },
  ],
})

export const inLastYear = (variables: unknown) => JSON.stringify(variables).includes('2025-')

export const lastYearPath = `${path}&compare=lastYear`

export const headerSort = (grid: HTMLElement, column: string) =>
  grid.querySelector(`.ag-header-cell[col-id="${column}"]`)?.getAttribute('aria-sort')

export const tablesOf = async () => {
  const gridA = await within(await screen.findByRole('region', { name: /Zeitraum A/ })).findByRole(
    'grid',
  )
  const gridB = await within(screen.getByRole('region', { name: /Zeitraum B/ })).findByRole('grid')
  await waitFor(() => expect(cell(gridA, '2026-11-02', 'period')).not.toBeNull())
  await waitFor(() => expect(cell(gridB, '2025-11-03', 'period')).not.toBeNull())
  return { gridA, gridB }
}

/** The track chart of a compare panel; its plot spans x = 44 to x = 792 of the 800 px wide chart. */
export const trackChartOf = (range: string) =>
  within(screen.getByRole('region', { name: new RegExp(range) }))
    .getByRole('img', { name: /^Diagramm:/ })
    .querySelector('.recharts-wrapper') as HTMLElement

export const hoverBucket = (chart: HTMLElement, index: number, bucketCount: number) =>
  fireEvent.mouseMove(chart, {
    clientX: 44 + ((792 - 44) / bucketCount) * (index + 0.5),
    clientY: 100,
  })

export const tooltipOf = (chart: HTMLElement) =>
  chart.closest('[role="img"]')?.querySelector(`.${ACTIVE_BUCKET_CLASS}`)?.textContent ?? ''

/** The mocked server of the dashboard; saved views go to the server of the running test. */
export function dashboardHandlers(savedViews: () => ReturnType<typeof createSavedViewsServer>) {
  const handler =
    (overrides: Record<string, unknown> = {}) =>
    (operation: string, variables: unknown = {}) => {
      if (operation === ACTIVITIES && isWarmUp(variables) && !overrides[ACTIVITIES]) {
        return { data: { activities: { nodes: [], pageInfo: noMore } } }
      }
      const responses: Record<string, unknown> = {
        [ACTIVITIES]: {
          data: {
            activities: {
              nodes: [
                activity('2026-11-03T10:00:00Z', 40, 80),
                activity('2026-11-04T10:00:00Z', 20, 40),
                activity('2026-11-11T10:00:00Z', 30, null),
              ],
              pageInfo: noMore,
            },
          },
        },
        [BODY_STATS]: {
          data: {
            bodyStats: {
              nodes: [body('2026-11-03T08:00:00Z', 71), body('2026-11-05T08:00:00Z', 73)],
              pageInfo: noMore,
            },
          },
        },
        [EVENTS]: {
          data: {
            events: {
              nodes: [
                {
                  id: 'e1',
                  name: 'Sturz am Pass',
                  type: { color: 'ORANGE' },
                  startDate: '2026-11-04',
                  endDate: null,
                },
              ],
              pageInfo: noMore,
            },
          },
        },
        [OPTIONS]: {
          data: {
            activityTypes,
            tags: { nodes: [{ id: 't1', name: 'Rennen' }], pageInfo: noMore },
          },
        },
        ...overrides,
      }
      return (
        responses[operation] ?? savedViews().handle(operation, variables as Record<string, unknown>)
      )
    }

  const compareHandler =
    (rangeB: Record<string, unknown> = {}) =>
    (operation: string, variables: unknown = {}) => {
      const savedView = savedViews().handle(operation, variables as Record<string, unknown>)
      if (savedView) return savedView
      if (!inLastYear(variables)) return handler()(operation, variables)
      const responses: Record<string, unknown> = {
        [ACTIVITIES]: {
          data: {
            activities: {
              nodes: isWarmUp(variables) ? [] : [activity('2025-11-04T10:00:00Z', 50, 90)],
              pageInfo: noMore,
            },
          },
        },
        [BODY_STATS]: { data: { bodyStats: { nodes: [], pageInfo: noMore } } },
        [EVENTS]: { data: { events: { nodes: [], pageInfo: noMore } } },
        ...rangeB,
      }
      return responses[operation]
    }

  return { handler, compareHandler }
}
