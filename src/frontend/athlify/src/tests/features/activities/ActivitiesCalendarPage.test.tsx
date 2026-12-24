import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActivitiesCalendarPage } from '../../../features/activities/calendar/ActivitiesCalendarPage'
import { ActivitiesViewToggle } from '../../../features/activities/ActivitiesViewToggle'
import { renderWithRelay, type Handler } from '../../utils/relay'
import { activityTypes, roadType } from '../../utils/activityTypes'

const CALENDAR = 'useCalendarDataActivitiesQuery'
const noMore = { endCursor: null, hasNextPage: false }

const node = (id: string, date: string, extra: Record<string, unknown> = {}) => ({
  id,
  date,
  type: roadType,
  description: 'Feierabendrunde',
  time: 3600,
  elapsedTime: 4500,
  distance: 30,
  averageSpeed: 30,
  elevationGain: 200,
  tss: 50,
  heartRateMin: null,
  heartRateMax: null,
  heartRateAverage: null,
  mood: null,
  effort: null,
  wind: null,
  merge: null,
  bike: null,
  gadgets: [],
  tags: [],
  ...extra,
})

const handler =
  (
    nodes: unknown[] | 'error' = [
      node('a1', '2026-11-03T10:00:00'),
      node('a2', '2026-11-03T12:00:00'),
    ],
  ) =>
  (operation: string): unknown => {
    if (operation === 'ActivitiesCalendarPageQuery') {
      return {
        data: {
          activityTypes,
          bikes: { nodes: [] },
          tags: { nodes: [{ id: 't1', name: 'Rennen' }] },
        },
      }
    }
    if (operation === CALENDAR) {
      if (nodes === 'error') return { data: null, errors: [{ message: 'x' }] }
      return {
        data: { activities: { nodes, pageInfo: noMore } },
      }
    }
    return { data: {} }
  }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 26, 12))
})
afterEach(() => vi.useRealTimers())

const render = (h: Handler = handler(), path = '/activities/calendar') =>
  renderWithRelay(<ActivitiesCalendarPage />, h, { path, routePath: '/activities/calendar' })

describe('ActivitiesCalendarPage', () => {
  it('shows weeks Monday first with all activities of a day as cards', async () => {
    render()
    const day = await screen.findByRole('group', { name: /03\.11\.2026, 2 Aktivitäten/ })
    expect(within(day).getAllByRole('button')).toHaveLength(2)
    expect(screen.getAllByRole('group', { name: /Zusammenfassung der Woche ab/ })).toHaveLength(13)
    expect(
      screen.getByRole('group', { name: /Zusammenfassung der Woche ab 26\.10\.2026/ }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Mo').length).toBeGreaterThan(0)
  })

  it('names the month of the week in view and numbers the weeks', async () => {
    render()
    await screen.findByRole('group', { name: /03\.11\.2026/ })
    expect(screen.getByRole('heading', { name: /November 2026/ })).toBeInTheDocument()
    const summary = screen.getByRole('group', { name: /Zusammenfassung der Woche ab 23\.11\.2026/ })
    expect(within(summary).getByText('KW 48')).toBeInTheDocument()
  })

  it('sums the week in the summary', async () => {
    render()
    const summary = await screen.findByRole('group', {
      name: /Zusammenfassung der Woche ab 02\.11\.2026/,
    })
    expect(within(summary).getByText('2:00:00')).toBeInTheDocument()
    expect(within(summary).getByText('60.0 km')).toBeInTheDocument()
  })

  it('requests the weeks around today together with the URL filters', async () => {
    const { calls } = render(
      handler(),
      '/activities/calendar?month=2026-11&type=type-road&q=Runde&from=2026-01-01',
    )
    await screen.findByRole('group', { name: /03\.11\.2026/ })
    const [variables] = calls(CALENDAR)
    const text = JSON.stringify(variables)
    expect(text).toContain('"type":{"id":{"in":["type-road"]}}')
    expect(text).toContain('Runde')
    expect(text).not.toContain('2026-01-01')
    expect(text).toContain('"gte":"' + new Date(2026, 9, 12).toISOString())
  })

  it('loads the weeks and their warm-up in one request', async () => {
    const { calls } = render()
    await screen.findByRole('group', { name: /03\.11\.2026/ })
    expect(calls(CALENDAR)).toHaveLength(1)
    expect(JSON.stringify(calls(CALENDAR)[0])).toContain('"tss":{"neq":null}')
  })

  it('loads the earlier weeks when scrolled to the top', async () => {
    const { calls } = render()
    const area = await screen.findByRole('region', { name: 'Aktivitätenkalender' })
    await screen.findByRole('group', { name: /03\.11\.2026/ })
    fireEvent.scroll(area)
    await waitFor(() =>
      expect(
        calls(CALENDAR).some((item) =>
          JSON.stringify(item).includes('"gte":"' + new Date(2026, 7, 17).toISOString()),
        ),
      ).toBe(true),
    )
    expect(
      await screen.findByRole('group', { name: /Zusammenfassung der Woche ab 17\.08\.2026/ }),
    ).toBeInTheDocument()
  })

  it('opens the edit dialog from a card', async () => {
    const { user } = render()
    const day = await screen.findByRole('group', { name: /03\.11\.2026/ })
    await user.click(within(day).getAllByRole('button')[0])
    expect(await screen.findByRole('dialog', { name: 'Aktivität bearbeiten' })).toBeInTheDocument()
  })

  it('offers the type, tag and search filters in the banner and no wind filter', async () => {
    render()
    await screen.findByRole('group', { name: /03\.11\.2026/ })
    expect(screen.getByRole('button', { name: /Aktivitätstyp/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tag/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Schnellfilter' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Wind/ })).not.toBeInTheDocument()
  })

  it('jumps to a month chosen in the month picker', async () => {
    const { user, calls } = render()
    await screen.findByRole('group', { name: /03\.11\.2026/ })
    await user.click(screen.getByRole('button', { name: 'Monat wählen, November 2026' }))
    await user.click(await screen.findByText('Mär'))
    expect(await screen.findByRole('heading', { name: /März 2026/ })).toBeInTheDocument()
    expect(
      await screen.findByRole('group', { name: /Zusammenfassung der Woche ab 02\.03\.2026/ }),
    ).toBeInTheDocument()
    expect(calls(CALENDAR)).toHaveLength(2)
  })

  it('shows a retryable error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(handler('error'))
    expect(await screen.findByText('Der Kalender konnte nicht geladen werden.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeInTheDocument()
  })

  async function openEdit(user: ReturnType<typeof render>['user']) {
    const day = await screen.findByRole('group', { name: /03\.11\.2026/ })
    await user.click(within(day).getAllByRole('button')[0])
    return screen.findByRole('dialog', { name: 'Aktivität bearbeiten' })
  }

  it('saves an edited activity and reloads the weeks', async () => {
    const base = handler()
    const { user, calls } = render((operation) =>
      operation === 'useActivityMutationsUpdateMutation'
        ? { data: { updateActivity: { id: 'a1' } } }
        : base(operation),
    )
    const dialog = await openEdit(user)
    const distance = within(dialog).getByRole('textbox', { name: 'Distanz' })

    await user.clear(distance)
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))
    expect(calls('useActivityMutationsUpdateMutation')).toHaveLength(0)
    await user.type(distance, '42,5')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(calls('useActivityMutationsUpdateMutation')[0]).toMatchObject({
      id: 'a1',
      input: { distance: 42.5, elapsedTime: 4500, tss: 50 },
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(calls(CALENDAR).length).toBeGreaterThan(1))
  })

  it.each([
    ['72,5', 72.5],
    ['', null],
  ])('saves the TSS "%s" from the dialog', async (text, tss) => {
    const base = handler()
    const { user, calls } = render((operation) =>
      operation === 'useActivityMutationsUpdateMutation'
        ? { data: { updateActivity: { id: 'a1' } } }
        : base(operation),
    )
    const dialog = await openEdit(user)
    const field = within(dialog).getByRole('textbox', { name: 'TSS' })

    await user.clear(field)
    if (text) await user.type(field, text)
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(calls('useActivityMutationsUpdateMutation')[0]).toMatchObject({ input: { tss } })
  })

  it('picks the type and the tags in the dialog with the entity pickers', async () => {
    const base = handler()
    const { user, calls } = render((operation) =>
      operation === 'useActivityMutationsUpdateMutation'
        ? { data: { updateActivity: { id: 'a1' } } }
        : base(operation),
    )
    const dialog = await openEdit(user)

    await user.click(within(dialog).getByRole('button', { name: /Typ/ }))
    await user.keyboard('grav{Enter}')
    await user.click(within(dialog).getByRole('button', { name: /Tags/ }))
    await waitFor(() => expect(screen.getByRole('combobox', { name: /Tags/ })).toHaveFocus())
    await user.keyboard(' ')
    await user.keyboard('{Escape}')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(calls('useActivityMutationsUpdateMutation')[0]).toMatchObject({
      id: 'a1',
      input: { typeId: 'type-gravel', tagIds: ['t1'] },
    })
  })

  describe('choosing a bike', () => {
    const grail = {
      id: 'bike-1',
      uid: 'u1',
      hasPhoto: false,
      brand: 'Canyon',
      model: 'Grail',
      nickname: null,
    }
    const elemnt = {
      id: 'gadget-1',
      uid: 'u2',
      hasPhoto: false,
      brand: 'Wahoo',
      model: 'Elemnt',
      nickname: null,
      purchaseDate: null,
      deactivationDate: null,
      bikes: [{ id: 'bike-1' }],
    }
    const equipped = () => {
      const base = handler()
      return (operation: string): unknown => {
        if (operation === 'ActivitiesCalendarPageQuery') {
          const data = (base(operation) as { data: Record<string, unknown> }).data
          return {
            data: { ...data, bikes: { nodes: [grail] }, gadgets: { nodes: [elemnt] } },
          }
        }
        return operation === 'useActivityMutationsUpdateMutation'
          ? { data: { updateActivity: { id: 'a1' } } }
          : base(operation)
      }
    }

    it('adds the gadgets mounted on the bike and saves them', async () => {
      const { user, calls } = render(equipped())
      const dialog = await openEdit(user)

      await user.click(within(dialog).getByRole('button', { name: /Fahrrad/ }))
      await user.keyboard('grail{Enter}')
      expect(await within(dialog).findByText('Wahoo Elemnt')).toBeVisible()
      await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

      expect(calls('useActivityMutationsUpdateMutation')[0]).toMatchObject({
        input: { bikeId: 'bike-1', gadgetIds: ['gadget-1'] },
      })
    })

    it('keeps a gadget the user removed after the pre-fill', async () => {
      const { user, calls } = render(equipped())
      const dialog = await openEdit(user)

      await user.click(within(dialog).getByRole('button', { name: /Fahrrad/ }))
      await user.keyboard('grail{Enter}')
      await user.click(
        await within(dialog).findByRole('button', { name: /Wahoo Elemnt.*entfernen/ }),
      )
      await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

      expect(calls('useActivityMutationsUpdateMutation')[0]).toMatchObject({
        input: { bikeId: 'bike-1', gadgetIds: [] },
      })
    })
  })

  it('groups the fields into sections with the name first', async () => {
    const { user } = render()
    const dialog = await openEdit(user)

    expect(
      within(dialog)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual([
      'Aktivität',
      'Leistung',
      'Herzfrequenz (bpm)',
      'Befinden und Bedingungen',
      'Ausrüstung und Tags',
      'Notizen',
    ])
    expect(within(dialog).getAllByRole('textbox')[0]).toBe(
      within(dialog).getByRole('textbox', { name: 'Name' }),
    )
  })

  it('rates with the sliders, saves with Enter and removes a tag chip', async () => {
    const base = handler()
    const { user, calls } = render((operation) =>
      operation === 'useActivityMutationsUpdateMutation'
        ? { data: { updateActivity: { id: 'a1' } } }
        : base(operation),
    )
    const dialog = await openEdit(user)

    await user.click(within(dialog).getByRole('button', { name: /Tags/ }))
    await waitFor(() => expect(screen.getByRole('combobox', { name: /Tags/ })).toHaveFocus())
    await user.keyboard(' {Escape}')
    await user.click(await within(dialog).findByRole('button', { name: /entfernen/ }))
    within(dialog).getByRole('slider', { name: 'Stimmung' }).focus()
    await user.keyboard('4')
    within(dialog).getByRole('slider', { name: 'Wind' }).focus()
    await user.keyboard('2')
    await user.click(within(dialog).getByRole('button', { name: 'Wind leeren' }))
    within(dialog).getByRole('slider', { name: 'Anstrengung' }).focus()
    await user.keyboard('7')
    expect(within(dialog).getByText('🥵 7 · Hart')).toBeInTheDocument()
    await user.keyboard('{Enter}')

    expect(calls('useActivityMutationsUpdateMutation')[0]).toMatchObject({
      input: { effort: 7, mood: 4, wind: null, tagIds: [] },
    })
  })

  it('moves the focus back to the slider after clearing a rating', async () => {
    const { user } = render()
    const dialog = await openEdit(user)
    const wind = within(dialog).getByRole('slider', { name: 'Wind' })
    wind.focus()
    await user.keyboard('2')

    await user.click(within(dialog).getByRole('button', { name: 'Wind leeren' }))

    expect(wind).toHaveFocus()
    expect(wind).toHaveAttribute('aria-valuetext', 'Nicht gesetzt')
  })

  it('shows the elapsed time hint behind an info button', async () => {
    const { user } = render()
    const dialog = await openEdit(user)
    const hint = 'Inklusive Pausen. Leer = wie Dauer.'
    expect(within(dialog).getByRole('textbox', { name: 'Gesamtzeit' })).toHaveAccessibleDescription(
      hint,
    )

    await user.click(within(dialog).getByRole('button', { name: 'Hinweis zu Gesamtzeit' }))

    expect(await screen.findAllByText(hint)).toHaveLength(2)
  })

  it('focuses the first invalid field after a failed save', async () => {
    const { user } = render()
    const dialog = await openEdit(user)
    const distance = within(dialog).getByRole('textbox', { name: 'Distanz' })

    await user.clear(distance)
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(distance).toHaveFocus())
  })

  it('rejects a negative TSS in the dialog', async () => {
    const { user, calls } = render()
    const dialog = await openEdit(user)
    const field = within(dialog).getByRole('textbox', { name: 'TSS' })

    await user.clear(field)
    await user.type(field, '-5')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(within(dialog).getByText('Bitte einen Wert ab 0 eingeben.')).toBeInTheDocument()
    expect(calls('useActivityMutationsUpdateMutation')).toHaveLength(0)
  })

  it('rejects an elapsed time shorter than the duration in the dialog', async () => {
    const { user, calls } = render()
    const dialog = await openEdit(user)
    const elapsed = within(dialog).getByRole('textbox', { name: 'Gesamtzeit' })
    expect(elapsed).toHaveValue('1:15:00')

    await user.clear(elapsed)
    await user.type(elapsed, '0:30')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(
      within(dialog).getByText('Die Gesamtzeit darf nicht kürzer als die Dauer sein.'),
    ).toBeInTheDocument()
    expect(calls('useActivityMutationsUpdateMutation')).toHaveLength(0)
  })

  it('deletes an activity only after a confirmation', async () => {
    const base = handler()
    const { user, calls } = render((operation) =>
      operation === 'useActivityMutationsDeleteMutation'
        ? { data: { deleteActivity: 'a1' } }
        : base(operation),
    )
    const dialog = await openEdit(user)

    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))
    expect(calls('useActivityMutationsDeleteMutation')).toHaveLength(0)
    const confirmation = await screen.findByRole('alertdialog')
    await user.click(within(confirmation).getByRole('button', { name: 'Löschen' }))

    await waitFor(() =>
      expect(calls('useActivityMutationsDeleteMutation')).toEqual([
        expect.objectContaining({ id: 'a1' }),
      ]),
    )
  })
})

describe('ActivitiesViewToggle', () => {
  it('carries the shared filters to the other view and drops the others', async () => {
    const { user, router } = renderWithRelay(
      <ActivitiesViewToggle current="table" />,
      () => ({ data: {} }),
      {
        path: '/activities?type=type-road&q=a&filter.name.filter=x&from=2026-01-01&sort=-tss',
        routePath: '/activities',
      },
    )
    await user.click(screen.getByRole('button', { name: 'Kalender' }))
    expect(router.state.location.pathname).toBe('/activities/calendar')
    expect(router.state.location.search).toBe('?type=type-road&q=a&filter.name.filter=x')
  })
})
