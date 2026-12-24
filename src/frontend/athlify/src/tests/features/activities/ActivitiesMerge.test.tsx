import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ACTIVITIES_COLUMN_STORAGE_KEY,
  activitiesColumnIds,
} from '../../../features/activities/ActivitiesGridState'
import { ActivitiesPage } from '../../../features/activities/ActivitiesPage'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { activityTypes, gravelType, roadType } from '../../utils/activityTypes'

beforeEach(() => mockGridViewport())
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.localStorage.removeItem(ACTIVITIES_COLUMN_STORAGE_KEY)
})

const QUERY = 'ActivitiesPageQuery'
const GRID = 'ActivitiesTablePageQuery'
const MERGE = 'useActivityMergeMutationsMergeMutation'
const ADD = 'useActivityMergeMutationsAddMutation'
const RESET = 'useActivityMergeMutationsResetMutation'
const REMOVE = 'useActivityMergeMutationsRemoveMutation'
const SPLIT = 'useActivityMergeMutationsSplitMutation'
const DETAIL = 'ActivityMergeDialogQuery'
const DELETE = 'useActivityMutationsDeleteMutation'

type Activity = Record<string, unknown> & { id: string }

const base: Activity = {
  __typename: 'Activity',
  id: 'activity-1',
  date: '2026-10-16T08:00:00Z',
  type: roadType,
  time: 5400,
  elapsedTime: null,
  distance: 42.5,
  averageSpeed: 28.3,
  elevationGain: 300,
  tss: null,
  name: null,
  description: 'Morgenrunde',
  heartRateMin: null,
  heartRateMax: null,
  heartRateAverage: null,
  mood: null,
  effort: null,
  wind: null,
  source: 'MANUAL',
  bike: null,
  gadgets: [],
  tags: [],
}

const other: Activity = {
  ...base,
  id: 'activity-2',
  date: '2026-10-16T12:00:00Z',
  description: 'Heimweg',
}

const merged: Activity = { ...base, id: 'merged-1', description: 'Kaffeepause', source: 'MERGED' }

const original = (id: string, description: string) => ({ ...base, id, description })

const detail = {
  data: {
    node: {
      ...merged,
      mergedActivities: [original('original-1', 'Teil eins'), original('original-2', 'Teil zwei')],
    },
  },
}

const lookups = {
  data: {
    latest: { nodes: [{ id: base.id, type: base.type }] },
    activityTypes,
    bikes: { nodes: [], pageInfo: { hasNextPage: false } },
    gadgets: { nodes: [], pageInfo: { hasNextPage: false } },
    tags: { nodes: [], pageInfo: { hasNextPage: false } },
  },
}

const rows = (nodes: Activity[]) => ({
  data: {
    activities: {
      totalCount: nodes.length,
      nodes,
      pageInfo: { hasNextPage: false, endCursor: nodes.at(-1)?.id ?? null },
    },
  },
})

function showColumns(...columnIds: (typeof activitiesColumnIds)[number][]) {
  const visible = new Set(columnIds)
  window.localStorage.setItem(
    ACTIVITIES_COLUMN_STORAGE_KEY,
    JSON.stringify(activitiesColumnIds.map((colId) => ({ colId, hide: !visible.has(colId) }))),
  )
}

const handlerFor =
  (nodes: Activity[], extra: Record<string, unknown> = {}) =>
  (operation: string) => {
    if (operation === QUERY) return lookups
    if (operation === GRID) return rows(nodes)
    if (operation === DETAIL) return detail
    return extra[operation]
  }

const page = (handler: ReturnType<typeof handlerFor>) =>
  renderWithRelay(<ActivitiesPage />, handler, { path: '/activities', routePath: '/activities' })

const checkboxes = () =>
  waitFor(() => {
    const boxes = screen.getAllByRole('checkbox', { hidden: true })
    if (boxes.length === 0) throw new Error('No row checkboxes yet.')
    return boxes
  })

const openOriginals = async (user: ReturnType<typeof page>['user']) => {
  const [button] = await screen.findAllByRole('button', {
    name: 'Ursprüngliche Aktivitäten anzeigen',
  })
  await user.click(button)
  return screen.findByRole('dialog')
}

describe('merging activities in the table', () => {
  it('merges the ticked activities', async () => {
    showColumns('merge', 'date')
    const { user, calls } = page(
      handlerFor([base, other], {
        [MERGE]: { data: { mergeActivities: { __typename: 'Activity', id: 'merged-9' } } },
      }),
    )

    expect(await screen.findByRole('button', { name: 'Merge (0)' })).toBeDisabled()
    for (const index of [0, 1]) {
      await user.click((await checkboxes())[index])
      await screen.findByRole('button', { name: `Merge (${index + 1})` })
    }
    await user.click(screen.getByRole('button', { name: 'Merge (2)' }))

    const dialog = await screen.findByRole('dialog')
    const preview = within(dialog).getByRole('group', {
      name: 'Die zusammengeführte Aktivität, wie sie gespeichert wird',
    })
    expect(preview).toHaveTextContent('3:00')
    expect(preview).toHaveTextContent('85')
    expect(preview).toHaveTextContent('Gesamtzeit')
    expect(preview).toHaveTextContent('5:30')
    expect(calls(MERGE)).toHaveLength(0)
    await user.click(within(dialog).getByRole('button', { name: 'Merge speichern' }))

    await waitFor(() => expect(calls(MERGE)).toHaveLength(1))
    expect(calls(MERGE)[0]).toEqual({ activityIds: ['activity-1', 'activity-2'] })
    await waitFor(() => expect(calls(GRID).length).toBeGreaterThan(1))
  })

  it('warns when the activities differ but still lets the user merge them', async () => {
    showColumns('merge', 'date')
    const { user } = page(
      handlerFor([base, { ...other, date: '2026-10-17T12:00:00Z', type: gravelType }]),
    )

    for (const index of [0, 1]) {
      await user.click((await checkboxes())[index])
      await screen.findByRole('button', { name: `Merge (${index + 1})` })
    }
    await user.click(screen.getByRole('button', { name: 'Merge (2)' }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'verschiedene Tage, verschiedene Typen',
    )
    expect(within(dialog).getByRole('button', { name: 'Merge speichern' })).toBeEnabled()
  })

  it('shows the checkbox and the originals button on a merged activity', async () => {
    showColumns('merge', 'date')
    page(handlerFor([merged]))

    expect(
      (await screen.findAllByRole('button', { name: 'Ursprüngliche Aktivitäten anzeigen' })).length,
    ).toBeGreaterThan(0)
    const [box] = await checkboxes()
    expect(box).toBeEnabled()
  })

  it('merges a ticked merged activity with another one and tells that it is merged flat', async () => {
    showColumns('merge', 'date')
    const { user, calls } = page(
      handlerFor([merged, other], {
        [MERGE]: { data: { mergeActivities: { __typename: 'Activity', id: 'merged-2' } } },
        ActivityMergeCreateDialogQuery: {
          data: {
            nodes: [
              {
                __typename: 'Activity',
                id: merged.id,
                mergedActivities: [
                  original('original-1', 'Teil eins'),
                  original('original-2', 'Teil zwei'),
                ],
              },
            ],
          },
        },
      }),
    )

    for (const index of [0, 1]) {
      await user.click((await checkboxes())[index])
      await screen.findByRole('button', { name: `Merge (${index + 1})` })
    }
    await user.click(screen.getByRole('button', { name: 'Merge (2)' }))

    const dialog = await screen.findByRole('dialog')
    expect((await within(dialog).findAllByText(/Teil eins/)).length).toBeGreaterThan(0)
    expect(within(dialog).getByRole('note')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Merge speichern' }))
    await waitFor(() => expect(calls(MERGE)).toHaveLength(1))
  })

  it('resets a merged activity to its originals after a confirmation', async () => {
    showColumns('merge', 'date')
    const { user, calls } = page(
      handlerFor([merged], {
        [RESET]: { data: { resetMergedActivity: { __typename: 'Activity', id: merged.id } } },
      }),
    )

    const dialog = await openOriginals(user)
    await user.click(
      await within(dialog).findByRole('button', { name: 'Auf Originale zurücksetzen' }),
    )

    const confirm = await screen.findByRole('alertdialog')
    expect(calls(RESET)).toHaveLength(0)
    await user.click(within(confirm).getByRole('button', { name: 'Zurücksetzen' }))

    await waitFor(() => expect(calls(RESET)).toEqual([{ id: merged.id }]))
  })

  it('hides the merge button together with the merge column', async () => {
    showColumns('date')
    const { calls } = page(handlerFor([base, other]))

    await waitFor(() => expect(calls(GRID).length).toBeGreaterThan(0))
    expect(screen.queryAllByRole('checkbox', { hidden: true })).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /^Merge \(/ })).not.toBeInTheDocument()
  })

  it('lists the original activities of a merged activity', async () => {
    showColumns('merge', 'date')
    const { user } = page(handlerFor([merged]))

    const dialog = await openOriginals(user)

    expect(await within(dialog).findByText(/Teil eins/)).toBeInTheDocument()
    expect(within(dialog).getByText(/Teil zwei/)).toBeInTheDocument()
    expect(within(dialog).getByText('Kaffeepause')).toBeInTheDocument()
    expect(within(dialog).getByText('Zusammengeführt')).toBeInTheDocument()
  })

  it('opens the originals from the merge parameter of the URL', async () => {
    showColumns('merge', 'date')
    renderWithRelay(<ActivitiesPage />, handlerFor([merged]), {
      path: `/activities?merge=${merged.id}`,
      routePath: '/activities',
    })

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText(/Teil eins/)).toBeInTheDocument()
  })

  it('switches the originals dialog to full screen and back', async () => {
    showColumns('merge', 'date')
    const { user } = page(handlerFor([merged]))

    const dialog = await openOriginals(user)
    const toggle = await within(dialog).findByRole('button', { name: 'Vollbild' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)

    expect(await within(dialog).findByRole('button', { name: 'Vollbild beenden' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('keeps the elapsed time of an original edited in the dialog', async () => {
    showColumns('merge', 'date')
    const stopped = { ...original('original-1', 'Teil eins'), elapsedTime: 6300 }
    const { user, calls } = page((operation: string) => {
      if (operation === DETAIL) {
        return { data: { node: { ...merged, mergedActivities: [stopped] } } }
      }
      if (operation === 'useActivityMutationsUpdateMutation') {
        return { data: { updateActivity: stopped } }
      }
      return handlerFor([merged])(operation)
    })
    const dialog = await openOriginals(user)

    const cell = await within(dialog).findByRole('gridcell', { name: 'Teil eins' })
    cell.focus()
    await user.keyboard('{Enter}')
    const editor = (await screen.findAllByDisplayValue('Teil eins')).at(-1)!
    await user.clear(editor)
    await user.type(editor, 'Hinweg{Enter}')

    await waitFor(() => expect(calls('useActivityMutationsUpdateMutation')).toHaveLength(1))
    expect(calls('useActivityMutationsUpdateMutation')[0]).toMatchObject({
      input: { description: 'Hinweg', elapsedTime: 6300 },
    })
  })

  it('keeps the originals open when Escape cancels a cell edit', async () => {
    showColumns('merge', 'date')
    const { user } = page((operation: string) =>
      operation === DETAIL
        ? { data: { node: { ...merged, mergedActivities: [original('original-1', 'Teil eins')] } } }
        : handlerFor([merged])(operation),
    )
    const dialog = await openOriginals(user)
    const cell = await within(dialog).findByRole('gridcell', { name: 'Teil eins' })
    cell.focus()
    await user.keyboard('{Enter}')
    await screen.findAllByDisplayValue('Teil eins')

    await user.keyboard('{Escape}')
    await waitFor(() => expect(cell).toHaveFocus())
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('adds the ticked activities to a merge', async () => {
    showColumns('merge', 'date')
    const { user, calls } = page(
      handlerFor([merged, other], {
        [ADD]: { data: { addActivitiesToMerge: { __typename: 'Activity', id: merged.id } } },
      }),
    )

    const boxes = await checkboxes()
    await user.click(boxes[1])
    await screen.findByRole('button', { name: 'Merge (1)' })
    const dialog = await openOriginals(user)
    await user.click(
      await within(dialog).findByRole('button', { name: 'Ausgewählte Aktivität hinzufügen' }),
    )

    await waitFor(() =>
      expect(calls(ADD)).toEqual([{ mergeId: merged.id, activityIds: ['activity-2'] }]),
    )
  })

  it('removes an original, which splits a merge of two', async () => {
    showColumns('merge', 'date')
    const { user, calls } = page(
      handlerFor([merged], { [REMOVE]: { data: { removeActivityFromMerge: null } } }),
    )

    const dialog = await openOriginals(user)
    await within(dialog).findByText(/Teil eins/)
    const [remove] = within(dialog).getAllByRole('button', { name: /aus dem Merge lösen/ })
    await user.click(remove)

    await waitFor(() => expect(calls(REMOVE)).toHaveLength(1))
    expect(calls(REMOVE)[0]).toMatchObject({ mergeId: merged.id })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('splits a merge after a confirmation', async () => {
    showColumns('merge', 'date')
    const { user, calls } = page(
      handlerFor([merged], { [SPLIT]: { data: { splitActivity: merged.id } } }),
    )

    const dialog = await openOriginals(user)
    await user.click(await within(dialog).findByRole('button', { name: 'Merge aufteilen' }))

    const confirm = await screen.findByRole('alertdialog')
    expect(calls(SPLIT)).toHaveLength(0)
    await user.click(within(confirm).getByRole('button', { name: 'Aufteilen' }))

    await waitFor(() => expect(calls(SPLIT)).toEqual([{ id: merged.id }]))
  })

  it('warns that deleting a merged activity deletes its originals too', async () => {
    showColumns('actions', 'date')
    const { user } = page(handlerFor([merged]))

    const grid = await screen.findByRole('grid', { hidden: true })
    await user.click(await within(grid).findByRole('button', { name: 'Löschen' }))

    const confirm = await screen.findByRole('alertdialog')
    expect(confirm).toHaveTextContent('ursprünglichen Aktivitäten werden ebenfalls gelöscht')
  })

  const mergeButton = (count: number) =>
    screen.findByRole('button', { name: `Merge (${count})`, hidden: true })

  const tickBoth = async (user: ReturnType<typeof page>['user']) => {
    for (const index of [0, 1]) {
      await user.click((await checkboxes())[index])
      await mergeButton(index + 1)
    }
  }

  it('unticks a deleted activity', async () => {
    showColumns('actions', 'merge', 'date')
    const { user } = page(
      handlerFor([base, other], { [DELETE]: { data: { deleteActivity: base.id } } }),
    )

    await tickBoth(user)
    const [remove] = await screen.findAllByRole('button', { name: 'Löschen' })
    await user.click(remove)
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Löschen' }),
    )

    expect(await mergeButton(1)).toBeInTheDocument()
  })

  it('unticks the activities that were added to a merge', async () => {
    showColumns('merge', 'date')
    const { user } = page(
      handlerFor([merged, other], {
        [ADD]: { data: { addActivitiesToMerge: { __typename: 'Activity', id: merged.id } } },
      }),
    )

    await user.click((await checkboxes())[1])
    await mergeButton(1)
    const dialog = await openOriginals(user)
    await user.click(
      await within(dialog).findByRole('button', { name: 'Ausgewählte Aktivität hinzufügen' }),
    )

    expect(await mergeButton(0)).toBeInTheDocument()
  })

  it('unticks a merged activity that was split', async () => {
    showColumns('merge', 'date')
    const { user } = page(handlerFor([merged], { [SPLIT]: { data: { splitActivity: merged.id } } }))

    await user.click((await checkboxes())[0])
    await mergeButton(1)
    const dialog = await openOriginals(user)
    await user.click(await within(dialog).findByRole('button', { name: 'Merge aufteilen' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Aufteilen' }),
    )

    expect(await mergeButton(0)).toBeInTheDocument()
  })

  /** React reports a load error it recovers from as a window error, which fails the whole run. */
  const ignoreRecoveredError = (event: ErrorEvent) => event.preventDefault()
  afterEach(() => window.removeEventListener('error', ignoreRecoveredError))

  const failingUntilRepaired = (failing: string, nodes: Activity[], success: unknown) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    window.addEventListener('error', ignoreRecoveredError)
    const server = {
      repaired: false,
      handler: (operation: string) => {
        if (operation !== failing) return handlerFor(nodes)(operation)
        return server.repaired ? success : { data: null, errors: [{ message: 'boom' }] }
      },
    }
    return server
  }

  it('offers a retry in the originals dialog when they cannot be loaded', async () => {
    showColumns('merge', 'date')
    const server = failingUntilRepaired(DETAIL, [merged], detail)
    const { user } = page(server.handler)

    const dialog = await openOriginals(user)
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Die ursprünglichen Aktivitäten konnten nicht geladen werden.',
    )
    server.repaired = true
    await user.click(within(dialog).getByRole('button', { name: 'Erneut versuchen' }))

    expect((await within(dialog).findAllByText(/Teil eins/)).length).toBeGreaterThan(0)
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement))
  })

  it('offers a retry in the merge preview when the originals cannot be loaded', async () => {
    showColumns('merge', 'date')
    const originals = [original('original-1', 'Teil eins')]
    const server = failingUntilRepaired('ActivityMergeCreateDialogQuery', [merged, other], {
      data: { nodes: [{ __typename: 'Activity', id: merged.id, mergedActivities: originals }] },
    })
    const { user } = page(server.handler)

    await tickBoth(user)
    await user.click(screen.getByRole('button', { name: 'Merge (2)' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('alert')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Merge speichern' })).toBeDisabled()
    server.repaired = true
    await user.click(within(dialog).getByRole('button', { name: 'Erneut versuchen' }))

    expect(
      (await within(await screen.findByRole('dialog')).findAllByText(/Teil eins/)).length,
    ).toBeGreaterThan(0)
  })

  it('returns the focus to the originals button when the dialog is closed', async () => {
    showColumns('merge', 'date')
    const { user } = page(handlerFor([merged]))
    const [button] = await screen.findAllByRole('button', {
      name: 'Ursprüngliche Aktivitäten anzeigen',
    })

    await user.click(button)
    await within(await screen.findByRole('dialog')).findAllByText(/Teil eins/)
    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() =>
      expect(document.activeElement).toHaveAccessibleName('Ursprüngliche Aktivitäten anzeigen'),
    )
  })
})
