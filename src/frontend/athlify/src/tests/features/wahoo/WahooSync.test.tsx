import { screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { WahooSyncAction } from '../../../features/wahoo/WahooSyncAction'
import { graphqlError, renderWithRelay, type Handler } from '../../utils/relay'
import { activityTypes, roadType } from '../../utils/activityTypes'

const STATUS = 'WahooSyncActionQuery'
const PREVIEW = 'useWahooSyncPreviewMutation'
const IMPORT = 'useWahooSyncImportMutation'

const status = (overrides: Record<string, unknown> = {}) => ({
  data: {
    wahooStatus: {
      configured: true,
      connected: true,
      lastSyncAt: null,
      lastSyncError: null,
      ...overrides,
    },
  },
})

const duplicate = (id: string, preselected: boolean) => ({
  preselected,
  ride: {
    wahooWorkoutId: id,
    date: '2026-12-03T07:30:00Z',
    type: roadType,
    time: 3600,
    distance: 40.2,
    name: `Runde ${id}`,
  },
  match: {
    activityId: `activity-${id}`,
    date: '2026-12-03T07:00:00Z',
    time: 3500,
    distance: 40,
  },
})

const preview = (
  newRideCount: number,
  duplicates: ReturnType<typeof duplicate>[] = [],
  skippedCount = 0,
) => ({
  data: {
    previewWahooSync: {
      newRideCount,
      newRideDistance: 84.4,
      skippedCount,
      duplicates,
    },
  },
})

const imported = (overrides: Record<string, unknown> = {}) => ({
  data: {
    importWahooSync: {
      importedCount: 2,
      importedDistance: 84.4,
      linkedCount: 0,
      waitingCount: 0,
      skippedCount: 0,
      staleCount: 0,
      singleRide: null,
      ...overrides,
    },
  },
})

const answer =
  (operations: Record<string, unknown>): Handler =>
  (operation) =>
    operations[operation]

function render(operations: Record<string, unknown>) {
  const onImported = vi.fn()
  const rendered = renderWithRelay(
    <StrictMode>
      <WahooSyncAction onImported={onImported} />
    </StrictMode>,
    answer({
      [STATUS]: status(),
      useActivityTypeOptionsQuery: { data: { activityTypes } },
      ...operations,
    }),
  )
  return { ...rendered, onImported }
}

const open = async (user: ReturnType<typeof render>['user']) => {
  await user.click(await screen.findByRole('button', { name: 'Wahoo synchronisieren' }))
  return screen.findByRole('dialog')
}

describe('WahooSyncAction', () => {
  it('shows nothing when the server has no Wahoo setup', async () => {
    const { calls } = render({ [STATUS]: status({ configured: false, connected: false }) })

    await waitFor(() => expect(calls(STATUS).length).toBeGreaterThan(0))
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('shows nothing when the status cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { calls } = render({ [STATUS]: graphqlError('WAHOO_UNAVAILABLE') })

    await waitFor(() => expect(calls(STATUS).length).toBeGreaterThan(0))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('links to Settings while Wahoo is not connected', async () => {
    render({ [STATUS]: status({ connected: false }) })

    expect(await screen.findByRole('link', { name: 'Wahoo verbinden' })).toHaveAttribute(
      'href',
      '/settings',
    )
  })

  it('says why the latest synchronization failed', async () => {
    render({ [STATUS]: status({ lastSyncError: 'WAHOO_RATE_LIMITED' }) })

    expect(await screen.findByRole('link', { name: 'Details' })).toBeVisible()
    const sync = screen.getByRole('button', { name: 'Wahoo synchronisieren' })
    expect(sync).toBeVisible()
    expect(sync.getAttribute('title')).not.toMatch(/Zuletzt|synchronisieren/)
  })

  it('imports the new rides and the preselected link', async () => {
    const { user, calls, onImported } = render({
      [PREVIEW]: preview(2, [duplicate('1', true), duplicate('2', false)]),
      [IMPORT]: imported({ linkedCount: 1, waitingCount: 1 }),
    })
    const dialog = await open(user)

    expect(await within(dialog).findByText('Mögliche Duplikate (2)')).toBeVisible()
    expect(
      within(dialog).getByText(
        'Verknüpfen behält deine Werte. Das lässt sich nicht rückgängig machen.',
      ),
    ).toBeVisible()
    expect(calls(PREVIEW)).toHaveLength(1)
    expect(calls(IMPORT)).toHaveLength(0)

    await user.click(within(dialog).getByRole('button', { name: '2 Fahrten importieren' }))

    expect(await within(dialog).findByText('1 Fahrt verknüpft')).toBeVisible()
    expect(within(dialog).getByText('1 Fahrt wartet auf deine Entscheidung')).toBeVisible()
    expect(calls(IMPORT)).toEqual([
      {
        decisions: [{ wahooWorkoutId: '1', action: 'LINK', activityId: 'activity-1', typeId: null }],
      },
    ])

    await user.keyboard('{Escape}')
    expect(dialog).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Fertig' }))
    await waitFor(() => expect(onImported).toHaveBeenCalledTimes(1))
  })

  it('offers only to apply choices and says that skipping is permanent', async () => {
    const { user } = render({ [PREVIEW]: preview(0, [duplicate('1', false)]) })
    const dialog = await open(user)

    const submit = await within(dialog).findByRole('button', { name: 'Auswahl übernehmen' })
    expect(submit).toBeDisabled()
    expect(within(dialog).queryByText(/neue Fahrten/)).not.toBeInTheDocument()

    await user.click(within(dialog).getByText('Nie importieren'))

    expect(within(dialog).getByText('Wird nie mehr angeboten.')).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Auswahl übernehmen' })).toBeEnabled()
  })

  it('confirms choices that imported and linked nothing', async () => {
    const { user } = render({
      [PREVIEW]: preview(0, [duplicate('1', false)]),
      [IMPORT]: imported({ importedCount: 0, importedDistance: 0 }),
    })
    const dialog = await open(user)

    await user.click(await within(dialog).findByText('Nie importieren'))
    await user.click(within(dialog).getByRole('button', { name: 'Auswahl übernehmen' }))

    expect(await within(dialog).findByText('Auswahl übernommen.')).toBeVisible()
  })

  it('describes a single imported ride', async () => {
    const { user } = render({
      [PREVIEW]: preview(1),
      [IMPORT]: imported({
        importedCount: 1,
        singleRide: {
          date: '2026-12-04T07:30:00Z',
          name: 'Morgenrunde',
          distance: 42.3,
          time: 6060,
          elevationGain: 410,
        },
      }),
    })
    const dialog = await open(user)

    await user.click(await within(dialog).findByRole('button', { name: '1 Fahrt importieren' }))

    expect(await within(dialog).findByText(/04\.12\.2026 · Morgenrunde/)).toBeVisible()
  })

  it('says when there is nothing new', async () => {
    const { user, calls } = render({ [PREVIEW]: preview(0) })
    const dialog = await open(user)

    expect(await within(dialog).findByText('Alles aktuell. Keine neuen Fahrten.')).toBeVisible()
    expect(within(dialog).queryByRole('button', { name: 'Abbrechen' })).not.toBeInTheDocument()
    expect(calls(IMPORT)).toHaveLength(0)
  })

  it('explains skipped rides when there is nothing to import', async () => {
    const { user } = render({ [PREVIEW]: preview(0, [], 2) })
    const dialog = await open(user)

    expect(
      await within(dialog).findByText(
        '2 Fahrten übersprungen (ohne Dauer oder mit Datum in der Zukunft)',
      ),
    ).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Fertig' })).toBeVisible()
  })

  it('imports nothing when changed choices are discarded', async () => {
    const { user, calls, onImported } = render({
      [PREVIEW]: preview(1, [duplicate('1', false)]),
    })
    const dialog = await open(user)

    await user.click(await within(dialog).findByText('Neu importieren'))
    await user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }))
    await user.click(await screen.findByRole('button', { name: 'Verwerfen' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(calls(IMPORT)).toHaveLength(0)
    expect(onImported).not.toHaveBeenCalled()
  })

  it('explains a failed preview and asks again on request', async () => {
    let attempts = 0
    const { user } = renderWithRelay(<WahooSyncAction onImported={() => {}} />, (operation) => {
      if (operation === STATUS) return status()
      if (operation === 'useActivityTypeOptionsQuery') return { data: { activityTypes } }
      attempts += 1
      return attempts === 1 ? graphqlError('WAHOO_AUTHORIZATION_REVOKED') : preview(0)
    })
    const dialog = await open(user)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Die Verbindung zu Wahoo ist abgelaufen.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Erneut versuchen' }))

    expect(await within(dialog).findByText('Alles aktuell. Keine neuen Fahrten.')).toBeVisible()
  })
})
