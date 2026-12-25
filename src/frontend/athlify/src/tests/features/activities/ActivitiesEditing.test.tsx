import { GRID_PAGE_SIZE } from '../../../components/ag-grid/gridPaging'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActivitiesPage } from '../../../features/activities/ActivitiesPage'
import {
  ACTIVITIES_COLUMN_STORAGE_KEY,
  activitiesColumnIds,
} from '../../../features/activities/ActivitiesGridState'
import { mockGridViewport } from '../../utils/gridViewport'
import { renderWithRelay } from '../../utils/relay'
import { activityTypes, gravelType, roadType } from '../../utils/activityTypes'
import { mockWideViewport } from '../../utils/mockViewport'
import { openChip } from '../../utils/viewBar'

beforeEach(() => mockGridViewport())
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.localStorage.removeItem(ACTIVITIES_COLUMN_STORAGE_KEY)
})

const QUERY = 'ActivitiesPageQuery'
const GRID = 'ActivitiesTablePageQuery'
const CREATE = 'useActivityMutationsCreateMutation'
const UPDATE = 'useActivityMutationsUpdateMutation'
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
  elevationGain: null,
  tss: null,
  name: null,
  description: 'Feierabendrunde',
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

const canyon = {
  __typename: 'Bike',
  id: 'bike-1',
  uid: 'bike-uid-1',
  hasPhoto: false,
  brand: 'Canyon',
  model: 'Grail',
  nickname: null,
}

const second: Activity = {
  ...base,
  id: 'activity-2',
  date: '2026-10-14T08:00:00Z',
  type: gravelType,
  description: null,
  heartRateAverage: 142,
  bike: canyon,
  source: 'MERGED',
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

const lookups = (latest: Activity | undefined = base) => ({
  data: {
    latest: { nodes: latest ? [{ id: latest.id, type: latest.type }] : [] },
    activityTypes,
    bikes: { nodes: [canyon], pageInfo: { hasNextPage: false } },
    gadgets: {
      nodes: [
        {
          __typename: 'Gadget',
          id: 'gadget-1',
          brand: 'Wahoo',
          model: 'Elemnt',
          nickname: null,
          purchaseDate: null,
          deactivationDate: null,
          bikes: [{ id: 'bike-1' }],
        },
      ],
      pageInfo: { hasNextPage: false },
    },
    tags: {
      nodes: [{ __typename: 'Tag', id: 'tag-1', name: 'Intervall' }],
      pageInfo: { hasNextPage: false },
    },
  },
})

/** Serves the lookups and the rows; `after` replaces the rows once `trigger` has been called. */
function serve(before: Activity[], after: Activity[] = before, latest?: Activity) {
  let changed = false
  return {
    trigger: () => {
      changed = true
    },
    handler: (operation: string) => {
      if (operation === 'WahooSyncActionQuery')
        return { data: { wahooStatus: { configured: false } } }
      if (operation === QUERY) return lookups(latest ?? before[0])
      if (operation === GRID) return rows(changed ? after : before)
      return undefined
    },
  }
}

function showColumns(...columnIds: (typeof activitiesColumnIds)[number][]) {
  mockWideViewport()
  window.localStorage.setItem(
    ACTIVITIES_COLUMN_STORAGE_KEY,
    JSON.stringify(
      activitiesColumnIds.map((colId) => ({ colId, hide: !columnIds.includes(colId) })),
    ),
  )
}

type Handler = Parameters<typeof renderWithRelay>[1]

const page = (handler: Handler, path = '/activities') =>
  renderWithRelay(<ActivitiesPage />, handler, { path, routePath: '/activities' })

const okQuery = serve([base, second]).handler

// `hidden`: an open modal hides the table from the accessibility tree.
const table = () => screen.getByRole('grid', { hidden: true })
const activityCell = async (date: string) => {
  return waitFor(() => {
    const time = [...table().querySelectorAll('time')].find(
      (candidate) => candidate.getAttribute('datetime') === date,
    )
    if (!time) throw new Error(`No activity date found for ${date}.`)
    const cell = time.closest('[role="gridcell"]')
    if (!(cell instanceof HTMLElement)) throw new Error(`No activity cell found for ${date}.`)
    return cell
  })
}
const rowCount = () =>
  new Set([...table().querySelectorAll('[row-index]')].map((row) => row.getAttribute('row-index')))
    .size

const findRowActionButton = (date: string, name: string) => {
  const time = [...table().querySelectorAll('time')].find((candidate) =>
    candidate.textContent?.includes(date),
  )
  if (!time) throw new Error(`No activity date found for ${date}.`)
  const row = time.closest('[row-index]')
  if (!(row instanceof HTMLElement)) throw new Error(`No activity row found for ${date}.`)
  return within(row).getByRole('button', { name })
}
const rowActionButton = (date: string, name: string) =>
  waitFor(() => findRowActionButton(date, name))
const clickRowAction = (date: string, name: string) =>
  waitFor(() => fireEvent.click(findRowActionButton(date, name)))

describe('ActivitiesPage editing', () => {
  describe('row actions', () => {
    it('does not open an edit form from the row and exposes row actions as buttons', async () => {
      const { user } = page(okQuery)
      const row = await activityCell('2026-10-16T08:00:00Z')
      await user.click(row)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      expect(screen.queryByRole('button', { name: 'Duplizieren' })).not.toBeInTheDocument()
      expect(await rowActionButton('16.10.2026', 'Details anzeigen')).toBeInTheDocument()
      expect(await rowActionButton('16.10.2026', 'Löschen')).toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    }, 15000)

    it('opens every value of a row in the form and returns the focus on cancel', async () => {
      const { user, calls } = page(okQuery)
      await clickRowAction('16.10.2026', 'Details anzeigen')

      const dialog = await screen.findByRole('dialog', { name: 'Aktivität bearbeiten' })
      expect(within(dialog).getByRole('textbox', { name: /^Distanz/ })).toHaveValue(
        String(base.distance),
      )
      expect(within(dialog).getByRole('button', { name: 'Löschen' })).toBeInTheDocument()

      await user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(calls(UPDATE)).toHaveLength(0)
    }, 15000)

    it('can be hidden in the columns menu', async () => {
      const { user } = page(okQuery)
      expect(await rowActionButton('16.10.2026', 'Löschen')).toBeInTheDocument()

      const menu = await openChip(user, 'Darstellung')
      await user.click(within(menu).getByRole('checkbox', { name: 'Aktionen' }))

      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Details anzeigen' })).not.toBeInTheDocument(),
      )
    }, 20000)

    it('works with the keyboard alone', async () => {
      const { user } = page(okQuery)
      await waitFor(async () => {
        const dialog = screen.queryByRole('alertdialog', { name: 'Aktivität löschen?' })
        if (dialog) return dialog
        const button = findRowActionButton('16.10.2026', 'Löschen')
        expect(button.isConnected).toBe(true)
        button.focus()
        expect(button).toHaveFocus()
      })
      await user.keyboard('{Enter}')
    })
  })

  describe('inline editing', () => {
    it('saves nothing when the date cell is left unchanged, and saves a new date', async () => {
      showColumns('date')
      const server = serve([base])
      const { user, calls } = page((operation) =>
        operation === UPDATE ? { data: { updateActivity: base } } : server.handler(operation),
      )
      const openEditor = async () => {
        ;(await activityCell(base.date as string)).focus()
        await user.keyboard('{Enter}')
        const field = await screen.findByDisplayValue('16.10.2026')
        await waitFor(() => expect(field).toHaveFocus())
        return field
      }

      await openEditor()
      await user.tab()
      await user.keyboard('{Enter}')
      await waitFor(() => expect(screen.queryByDisplayValue('16.10.2026')).not.toBeInTheDocument())
      expect(calls(UPDATE)).toHaveLength(0)

      const field = await openEditor()
      await user.clear(field)
      await user.type(field, '15.10.2026{Enter}')
      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
    })

    it('pins a column from the column menu, stores the pin and unpins it again', async () => {
      showColumns('date', 'name', 'description')
      const { user } = page(okQuery)
      await activityCell(base.date as string)
      const popover = await openChip(user, 'Darstellung')
      const stored = () =>
        (
          JSON.parse(window.localStorage.getItem(ACTIVITIES_COLUMN_STORAGE_KEY)!) as {
            colId: string
            pinned?: string | null
          }[]
        ).find(({ colId }) => colId === 'description')?.pinned
      const choose = async (current: string, choice: string) => {
        await user.click(await within(popover).findByRole('button', { name: current }))
        await user.click(await screen.findByRole('menuitemradio', { name: choice }))
      }

      expect(
        within(popover).getByRole('button', { name: 'Aktionen: links angeheftet' }),
      ).toBeInTheDocument()
      await choose('Beschreibung: nicht angeheftet', 'Rechts anheften')
      await waitFor(() => expect(stored()).toBe('right'))
      await choose('Beschreibung: rechts angeheftet', 'Links anheften')
      await waitFor(() => expect(stored()).toBe('left'))
      await choose('Beschreibung: links angeheftet', 'Nicht angeheftet')
      await waitFor(() => expect(stored()).toBeNull())
    }, 15000)

    it.each([
      ['a wide', true, ['Name', 'Beschreibung', 'Gadgets']],
      ['a narrow', false, ['Name']],
    ])('starts a new browser on %s screen with the default columns', async (_, wide, shown) => {
      if (wide) mockWideViewport()
      const { user } = page(okQuery)
      await activityCell(base.date as string)

      const popover = await openChip(user, 'Darstellung')
      const ticked = (name: string) =>
        (within(popover).getByRole('checkbox', { name }) as HTMLInputElement).checked
      await waitFor(() => expect(ticked('Name')).toBe(true))
      for (const name of ['Name', 'Beschreibung', 'Gadgets']) {
        expect(ticked(name)).toBe(shown.includes(name))
      }
      for (const name of ['Gesamtzeit', 'Min. Herzfrequenz']) expect(ticked(name)).toBe(false)
    })

    it('reloads server-filtered rows after an edit no longer matches', async () => {
      mockWideViewport()
      window.localStorage.setItem(
        ACTIVITIES_COLUMN_STORAGE_KEY,
        JSON.stringify(
          activitiesColumnIds.map((colId) => ({ colId, hide: colId !== 'description' })),
        ),
      )
      const server = serve([base], [])
      const { user, calls, router } = page((operation) => {
        if (operation === UPDATE) {
          server.trigger()
          return { data: { updateActivity: { ...base, description: 'No longer matching' } } }
        }
        return server.handler(operation)
      }, '/activities?from=&q=Feierabendrunde')

      await screen.findByText('Feierabendrunde')
      const descriptionCell = within(table()).getByRole('gridcell', { name: 'Feierabendrunde' })
      descriptionCell.focus()
      await user.keyboard('{Enter}')
      const editors = await screen.findAllByDisplayValue('Feierabendrunde')
      const editor = editors.at(-1)!
      await user.clear(editor)
      await user.type(editor, 'No longer matching{Enter}')

      await waitFor(() => {
        expect(calls(UPDATE)).toHaveLength(1)
        expect(calls(GRID)).toHaveLength(2)
      })
      expect(calls(UPDATE)[0]).toMatchObject({
        id: 'activity-1',
        input: {
          description: 'No longer matching',
          time: 5400,
          distance: 42.5,
          typeId: 'type-road',
        },
      })
      expect(calls(GRID)[1]).toMatchObject({
        where: {
          or: [
            { name: { contains: 'Feierabendrunde' } },
            { description: { contains: 'Feierabendrunde' } },
          ],
        },
      })
      expect(router.state.location.search).toBe('?q=Feierabendrunde&from=')
      expect(await screen.findByText('Keine passenden Aktivitäten')).toBeInTheDocument()
      expect(screen.queryByText('Feierabendrunde')).not.toBeInTheDocument()
    })
  })

  describe('name', () => {
    const named: Activity = { ...base, name: 'Gotthard' }

    it('saves an edited name and keeps the other values', async () => {
      showColumns('date', 'name')
      const { user, calls } = page((operation) =>
        operation === UPDATE
          ? { data: { updateActivity: { ...named, name: 'Furka' } } }
          : serve([named]).handler(operation),
      )

      const cell = await waitFor(
        () => within(table()).getAllByRole('gridcell', { name: 'Gotthard' })[0],
      )
      cell.focus()
      await user.keyboard('{Enter}')
      const editor = await screen.findByDisplayValue('Gotthard')
      await user.clear(editor)
      await user.type(editor, 'Furka{Enter}')

      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({
        input: { name: 'Furka', description: 'Feierabendrunde' },
      })
    })
  })

  describe('TSS', () => {
    const loaded: Activity = { ...base, tss: 1234.5 }
    const render = () => {
      showColumns('date', 'tss')
      return page((operation) =>
        operation === UPDATE
          ? { data: { updateActivity: loaded } }
          : serve([loaded]).handler(operation),
      )
    }
    const openEditor = async ({ user }: ReturnType<typeof render>) => {
      const cell = await waitFor(
        () => within(table()).getAllByRole('gridcell', { name: "1'235" })[0],
      )
      cell.focus()
      await user.keyboard('{Enter}')
      return screen.findByDisplayValue('1234.5')
    }

    it('saves an edited TSS', async () => {
      const view = render()
      const editor = await openEditor(view)

      await view.user.clear(editor)
      await view.user.type(editor, '90,5{Enter}')

      await waitFor(() => expect(view.calls(UPDATE)).toHaveLength(1))
      expect(view.calls(UPDATE)[0]).toMatchObject({ input: { tss: 90.5, distance: 42.5 } })
    })

    it('clears the TSS', async () => {
      const view = render()
      const editor = await openEditor(view)

      await view.user.clear(editor)
      await view.user.keyboard('{Enter}')

      await waitFor(() => expect(view.calls(UPDATE)).toHaveLength(1))
      expect(view.calls(UPDATE)[0]).toMatchObject({ input: { tss: null } })
    })

    it('rejects a negative TSS with a message', async () => {
      const view = render()
      const editor = await openEditor(view)

      await view.user.clear(editor)
      await view.user.type(editor, '-5{Enter}')

      expect(await screen.findByText('Bitte einen Wert ab 0 eingeben.')).toBeInTheDocument()
      expect(view.calls(UPDATE)).toHaveLength(0)
    })

    it('cancels with Escape', async () => {
      const view = render()
      const editor = await openEditor(view)

      await view.user.clear(editor)
      await view.user.type(editor, '5{Escape}')

      await waitFor(() => expect(screen.queryByDisplayValue('5')).not.toBeInTheDocument())
      expect(view.calls(UPDATE)).toHaveLength(0)
    })
  })

  describe('effort, mood and wind', () => {
    it('saves an edited effort next to the mood and wind cells', async () => {
      showColumns('date', 'effort', 'mood', 'wind')
      const rated = { ...base, effort: 5, mood: 3, wind: 2 }
      const { user, calls } = page((operation) =>
        operation === UPDATE
          ? { data: { updateActivity: { ...rated, effort: 7 } } }
          : serve([rated]).handler(operation),
      )
      const cell = await waitFor(() => within(table()).getAllByRole('gridcell', { name: /5/ })[0])
      cell.focus()
      await user.keyboard('{Enter}')
      const slider = await screen.findByRole('slider', { name: 'Anstrengung' })
      expect(slider).toHaveAttribute('aria-valuetext', 'Mittel')
      await user.keyboard('7{Enter}')
      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({ input: { effort: 7 } })
    })

    it('opens the wind editor and saves the choice', async () => {
      showColumns('date', 'wind')
      const windy = { ...base, wind: 2 }
      const { user, calls } = page((operation) =>
        operation === UPDATE
          ? { data: { updateActivity: { ...windy, wind: 4 } } }
          : serve([windy]).handler(operation),
      )
      const cell = await waitFor(
        () => within(table()).getAllByRole('gridcell', { name: /Leicht/ })[0],
      )
      cell.focus()
      await user.keyboard('{Enter}')
      await screen.findByRole('slider', { name: 'Wind' })
      await user.keyboard('4{Enter}')
      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({ input: { wind: 4 } })
    })

    it('opens the mood editor and saves the choice', async () => {
      showColumns('date', 'mood')
      const happy = { ...base, mood: 3 }
      const { user, calls } = page((operation) =>
        operation === UPDATE
          ? { data: { updateActivity: { ...happy, mood: 5 } } }
          : serve([happy]).handler(operation),
      )
      const cell = await waitFor(
        () => within(table()).getAllByRole('gridcell', { name: /Neutral/ })[0],
      )
      cell.focus()
      await user.keyboard('{Enter}')
      await screen.findByRole('slider', { name: 'Stimmung' })
      await user.keyboard('{End}{Enter}')
      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({ input: { mood: 5 } })
    })
  })

  describe('entity pickers', () => {
    const editing = (handler?: (operation: string) => unknown) => {
      const server = serve([base])
      return page((operation) =>
        operation === UPDATE
          ? { data: { updateActivity: base } }
          : (handler?.(operation) ?? server.handler(operation)),
      )
    }
    const openPicker = async (
      user: ReturnType<typeof page>['user'],
      colId: string,
      name: string,
    ) => {
      await activityCell(base.date as string)
      const cell = await waitFor(() => {
        const found = table().querySelector<HTMLElement>(`[role="gridcell"][col-id="${colId}"]`)
        expect(found).not.toBeNull()
        return found!
      })
      await user.click(cell)
      const search = await screen.findByRole('combobox', { name })
      await waitFor(() => expect(search).toHaveFocus())
      return search
    }

    it.each([
      ['type', 'Typ', 'gravel', { typeId: 'type-gravel' }],
      ['bike', 'Fahrrad', 'grail', { bikeId: 'bike-1' }],
      ['gadgets', 'Gadgets', 'elemnt{ArrowDown} ', { gadgetIds: ['gadget-1'] }],
      ['tags', 'Tags', 'intervall{ArrowDown} ', { tagIds: ['tag-1'] }],
    ])('saves what the %s picker selects', async (colId, name, keys, input) => {
      showColumns('date', colId as (typeof activitiesColumnIds)[number])
      const { user, calls } = editing()
      await openPicker(user, colId, name)
      await user.keyboard(`${keys}{Enter}`)

      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({ input })
    })

    it('adds the gadgets mounted on the chosen bike to the saved activity', async () => {
      showColumns('date', 'bike')
      const { user, calls } = editing()
      await openPicker(user, 'bike', 'Fahrrad')
      await user.keyboard('grail{Enter}')

      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({
        input: { bikeId: 'bike-1', gadgetIds: ['gadget-1'] },
      })
    })

    it('opens the overflow popover of the gadgets cell without starting the editor', async () => {
      showColumns('date', 'gadgets')
      const withGadgets = {
        ...base,
        gadgets: [
          { id: 'gadget-1', brand: 'Wahoo', model: 'Elemnt', nickname: null },
          { id: 'gadget-2', brand: 'Garmin', model: 'Edge', nickname: null },
        ],
      }
      const { user } = page((operation) => serve([withGadgets]).handler(operation))
      await activityCell(base.date as string)
      const cell = await waitFor(() => {
        const found = table().querySelector<HTMLElement>('[role="gridcell"][col-id="gadgets"]')
        expect(found).not.toBeNull()
        return found!
      })

      await user.click(await within(cell).findByRole('button', { name: '1 weitere: Garmin Edge' }))

      const popover = await screen.findByRole('dialog', { name: '1 weitere' })
      expect(
        within(popover).getByRole('button', { name: 'Garmin Edge, Details anzeigen' }),
      ).toBeVisible()
      expect(screen.queryByRole('combobox', { name: 'Gadgets' })).not.toBeInTheDocument()
    })

    describe('equipment preview card', () => {
      const PREVIEW = 'useEquipmentPreviewQuery'
      const trigger = 'Canyon Grail, Details anzeigen'
      const bikeCell = async () => {
        showColumns('date', 'bike')
        const { user, calls } = page((operation) =>
          operation === PREVIEW
            ? {
                data: {
                  node: {
                    __typename: 'Bike',
                    __isEquipment: 'Bike',
                    id: 'bike-1',
                    uid: 'bike-uid-1',
                    brand: 'Canyon',
                    model: 'Grail',
                    nickname: null,
                    hasPhoto: false,
                    maintenanceCycles: [
                      {
                        id: 'cycle-1',
                        status: 'OK',
                        intervalDistance: 2000,
                        intervalDays: null,
                        distanceSinceService: 1500,
                        daysSinceService: null,
                      },
                    ],
                  },
                },
              }
            : serve([second]).handler(operation),
        )
        await activityCell(second.date as string)
        const cell = await waitFor(() => {
          const found = table().querySelector<HTMLElement>('[role="gridcell"][col-id="bike"]')
          expect(found).not.toBeNull()
          return found!
        })
        return { user, cell, calls }
      }

      it('requests nothing until the name is clicked and then shows the links', async () => {
        const { user, cell, calls } = await bikeCell()
        const name = await within(cell).findByRole('button', { name: trigger })
        expect(calls(PREVIEW)).toHaveLength(0)

        await user.click(name)

        const card = await screen.findByRole('dialog', { name: 'Canyon Grail' })
        expect(
          await within(card).findByRole('link', { name: 'Canyon Grail in der Garage öffnen' }),
        ).toHaveAttribute('href', '/garage/showroom?equipment=bike-1')
        expect(
          within(card).getByRole('link', { name: 'Nächste Wartung in 500 km, Wartung öffnen' }),
        ).toHaveAttribute('href', '/garage/showroom?equipment=bike-1&section=maintenance')
        expect(calls(PREVIEW)).toHaveLength(1)
      })

      it('closes with Escape and uses the cache when it opens again', async () => {
        const { user, cell, calls } = await bikeCell()
        const name = await within(cell).findByRole('button', { name: trigger })

        await user.click(name)
        await screen.findByRole('link', { name: 'Canyon Grail in der Garage öffnen' })
        await user.keyboard('{Escape}')
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        await user.click(name)

        expect(
          await screen.findByRole('link', { name: 'Canyon Grail in der Garage öffnen' }),
        ).toBeVisible()
        expect(calls(PREVIEW)).toHaveLength(1)
      })

      it('does not open the editor when the name is clicked', async () => {
        const { user, cell } = await bikeCell()

        await user.click(await within(cell).findByRole('button', { name: trigger }))

        await screen.findByRole('dialog', { name: 'Canyon Grail' })
        expect(screen.queryByRole('combobox', { name: 'Fahrrad' })).not.toBeInTheDocument()
      })

      it('opens the editor when the cell is clicked beside the name', async () => {
        const { user, cell } = await bikeCell()
        await within(cell).findByRole('button', { name: trigger })

        await user.click(cell)

        expect(await screen.findByRole('combobox', { name: 'Fahrrad' })).toBeInTheDocument()
      })

      it('opens the editor with Enter on the cell', async () => {
        const { user, cell } = await bikeCell()
        await within(cell).findByRole('button', { name: trigger })

        cell.focus()
        await user.keyboard('{Enter}')

        expect(await screen.findByRole('combobox', { name: 'Fahrrad' })).toBeInTheDocument()
      })
    })

    it('creates a tag inside the picker and saves it', async () => {
      showColumns('date', 'tags')
      const { user, calls } = editing((operation) =>
        operation === 'useCreateTagMutation'
          ? { data: { createTag: { id: 'tag-2', name: 'Winter', color: null } } }
          : undefined,
      )
      const search = await openPicker(user, 'tags', 'Tags')
      await user.keyboard('Winter{Enter}')

      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Winter' })).toHaveAttribute(
          'aria-selected',
          'true',
        ),
      )
      expect(search).toHaveFocus()
      await user.keyboard('{Enter}')

      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({ input: { tagIds: ['tag-2'] } })
    })
  })

  describe('elapsed time', () => {
    const stopped: Activity = { ...base, elapsedTime: 6300 }
    const render = () =>
      page((operation) =>
        operation === UPDATE
          ? { data: { updateActivity: stopped } }
          : serve([stopped]).handler(operation),
      )
    const edit = async (
      { user }: ReturnType<typeof render>,
      shown: string,
      editorName: string,
      text: string,
    ) => {
      const cell = await waitFor(() => within(table()).getAllByRole('gridcell', { name: shown })[0])
      cell.focus()
      await user.keyboard('{Enter}')
      const editor = await screen.findByRole('textbox', { name: editorName })
      await waitFor(() => expect(editor).toHaveFocus())
      await user.clear(editor)
      await user.type(editor, `${text}{Enter}`)
    }

    it('offers the column and hides it by default', async () => {
      mockWideViewport()
      const { user } = render()

      await openChip(user, 'Darstellung')

      const elapsed = await screen.findByRole('checkbox', { name: 'Gesamtzeit' })
      await waitFor(() => expect(elapsed).not.toBeChecked())
      expect(screen.getByRole('checkbox', { name: 'Dauer' })).toBeChecked()
    })

    it('shows "—" as not recorded', async () => {
      showColumns('date', 'elapsedTime')
      page(serve([base]).handler)

      expect(await screen.findByRole('img', { name: 'Nicht erfasst' })).toHaveTextContent('—')
    })

    it('saves an edited elapsed time', async () => {
      showColumns('date', 'elapsedTime')
      const view = render()

      await edit(view, '1:45:00', 'Gesamtzeit', '2:00')

      await waitFor(() => expect(view.calls(UPDATE)).toHaveLength(1))
      expect(view.calls(UPDATE)[0]).toMatchObject({ input: { time: 5400, elapsedTime: 7200 } })
    })

    it('clears the elapsed time', async () => {
      showColumns('date', 'elapsedTime')
      const view = render()

      await edit(view, '1:45:00', 'Gesamtzeit', '')

      await waitFor(() => expect(view.calls(UPDATE)).toHaveLength(1))
      expect(view.calls(UPDATE)[0]).toMatchObject({ input: { elapsedTime: null } })
    })

    it('keeps the elapsed time when the duration changes', async () => {
      showColumns('date', 'time')
      const view = render()

      await edit(view, '1:30:00', 'Dauer', '1:40')

      await waitFor(() => expect(view.calls(UPDATE)).toHaveLength(1))
      expect(view.calls(UPDATE)[0]).toMatchObject({ input: { time: 6000, elapsedTime: 6300 } })
    })

    it('rejects a duration above the elapsed time', async () => {
      showColumns('date', 'time')
      const view = render()

      await edit(view, '1:30:00', 'Dauer', '2:00')

      expect(
        await screen.findByText('Die Gesamtzeit darf nicht kürzer als die Dauer sein.'),
      ).toBeInTheDocument()
      expect(view.calls(UPDATE)).toHaveLength(0)
    })
  })

  describe('picker cell editors', () => {
    const updated = (input: Record<string, unknown>) => ({
      data: { updateActivity: { ...base, ...input } },
    })

    it('rejects a duration that overflows without sending a mutation', async () => {
      showColumns('date', 'time')
      const { user, calls } = page((operation) =>
        operation === UPDATE ? updated({}) : okQuery(operation),
      )

      const cell = await waitFor(
        () => within(table()).getAllByRole('gridcell', { name: '1:30:00' })[0],
      )
      cell.focus()
      await user.keyboard('{Enter}')
      const editor = await screen.findByRole('textbox', { name: 'Dauer' })
      await waitFor(() => expect(editor).toHaveFocus())
      await user.clear(editor)
      await user.type(editor, `${'9'.repeat(400)}:00{Enter}`)

      expect(await screen.findByText('Höchstens 596523:14:07.')).toBeInTheDocument()
      await waitFor(() =>
        expect(
          within(table()).getAllByRole('gridcell', { name: '1:30:00' }).length,
        ).toBeGreaterThan(0),
      )
      expect(calls(UPDATE)).toHaveLength(0)
      // Putting the old value back is not an edit: it must not be validated and toasted again.
      expect(screen.getAllByText('Höchstens 596523:14:07.')).toHaveLength(1)
    }, 30_000)

    it('saves a duration picked from the hours and minutes', async () => {
      showColumns('date', 'time')
      const { user, calls } = page((operation) =>
        operation === UPDATE ? updated({ time: 8100 }) : okQuery(operation),
      )

      const cell = await waitFor(
        () => within(table()).getAllByRole('gridcell', { name: '1:30:00' })[0],
      )
      cell.focus()
      await user.keyboard('{Enter}')
      await user.click(await screen.findByRole('button', { name: 'Dauer wählen' }))
      await user.click(
        within(await screen.findByRole('group', { name: 'Stunden' })).getByRole('button', {
          name: '02',
        }),
      )
      await user.click(
        within(screen.getByRole('group', { name: 'Minuten' })).getByRole('button', { name: '15' }),
      )
      const editor = screen.getByRole('textbox', { name: 'Dauer' })
      expect(editor).toHaveValue('2:15:00')
      editor.focus()
      await user.keyboard('{Enter}')

      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({ id: 'activity-1', input: { time: 8100 } })
    })

    it('saves a start time picked in the date editor', async () => {
      showColumns('date', 'time')
      const { user, calls } = page((operation) =>
        operation === UPDATE ? updated({}) : okQuery(operation),
      )

      const cell = await activityCell('2026-10-16T08:00:00Z')
      cell.focus()
      await user.keyboard('{Enter}')
      const dateInput = await screen.findByRole('textbox', { name: 'Datum' })
      await waitFor(() => expect(dateInput).toHaveFocus())
      await user.click(screen.getByRole('button', { name: 'Uhrzeit wählen' }))
      await user.click(
        within(await screen.findByRole('group', { name: 'Stunden' })).getByRole('button', {
          name: '06',
        }),
      )
      await user.click(
        within(screen.getByRole('group', { name: 'Minuten' })).getByRole('button', { name: '30' }),
      )
      dateInput.focus()
      await user.keyboard('{Enter}')

      const local = new Date('2026-10-16T08:00:00Z')
      local.setHours(6, 30)
      await waitFor(() => expect(calls(UPDATE)).toHaveLength(1))
      expect(calls(UPDATE)[0]).toMatchObject({ input: { date: local.toISOString() } })
    })

    it('rejects an unreadable date without sending a mutation', async () => {
      showColumns('date', 'time')
      const { user, calls } = page((operation) =>
        operation === UPDATE ? updated({}) : okQuery(operation),
      )

      const cell = await activityCell('2026-10-16T08:00:00Z')
      cell.focus()
      await user.keyboard('{Enter}')
      const dateInput = await screen.findByRole('textbox', { name: 'Datum' })
      await waitFor(() => expect(dateInput).toHaveFocus())
      await user.clear(dateInput)
      await user.type(dateInput, '31.02.2026{Enter}')

      expect(
        await screen.findByText('Bitte im Format TT.MM.JJJJ, HH:MM eingeben.'),
      ).toBeInTheDocument()
      await activityCell('2026-10-16T08:00:00Z')
      expect(calls(UPDATE)).toHaveLength(0)
      expect(screen.getAllByText('Bitte im Format TT.MM.JJJJ, HH:MM eingeben.')).toHaveLength(1)
    })
  })

  describe('deleting', () => {
    it('asks first, removes the row, lowers the count and reloads the rows', async () => {
      const server = serve([base, second], [second])
      const { user, calls } = page((operation) => {
        if (operation === DELETE) {
          server.trigger()
          return { data: { deleteActivity: 'activity-1' } }
        }
        return server.handler(operation)
      })
      await clickRowAction('16.10.2026', 'Löschen')

      const confirm = await screen.findByRole('alertdialog', { name: 'Aktivität löschen?' })
      expect(confirm).toHaveTextContent(
        'Die Aktivität vom 16.10.2026 (Feierabendrunde) verschwindet aus allen Listen und Auswertungen.',
      )
      expect(confirm).not.toHaveTextContent('Merge')
      await user.click(within(confirm).getByRole('button', { name: 'Löschen' }))

      expect(await screen.findByText('Aktivität gelöscht.')).toBeInTheDocument()
      expect(calls(DELETE)).toEqual([{ id: 'activity-1' }])
      await waitFor(() => expect(rowCount()).toBe(1))
      // The row and its menu are gone; the count line takes the focus.
      await waitFor(() => expect(screen.getByText('1 Aktivität')).toHaveFocus())
      expect(calls(GRID)).toHaveLength(2)
      // The page asks again whether any activity is left.
      expect(calls(QUERY)).toHaveLength(2)
    })

    it('keeps the row when the server refuses the delete', async () => {
      const { user } = page((operation) =>
        operation === DELETE
          ? { data: { deleteActivity: null }, errors: [{ message: 'Failed' }] }
          : okQuery(operation),
      )
      await clickRowAction('16.10.2026', 'Löschen')
      const confirm = await screen.findByRole('alertdialog')
      await user.click(within(confirm).getByRole('button', { name: 'Löschen' }))

      expect(await screen.findByText(/Löschen fehlgeschlagen/)).toBeInTheDocument()
      expect(rowCount()).toBe(2)
      expect(screen.getByText('2 Aktivitäten')).toBeInTheDocument()
    })

    it('keeps the activity when cancelled', async () => {
      const { user, calls } = page(okQuery)
      await clickRowAction('16.10.2026', 'Löschen')
      const confirm = await screen.findByRole('alertdialog')

      await user.click(within(confirm).getByRole('button', { name: 'Abbrechen' }))

      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      expect(calls(DELETE)).toHaveLength(0)
      expect(rowCount()).toBe(2)
    })

    it('warns that the originals of a merged activity are deleted too and names the type when there is no description', async () => {
      page(okQuery)
      await clickRowAction('14.10.2026', 'Löschen')

      const confirm = await screen.findByRole('alertdialog')
      expect(confirm).toHaveTextContent('Die Aktivität vom 14.10.2026 (Gravel)')
      expect(confirm).toHaveTextContent(
        'Ihre ursprünglichen Aktivitäten werden ebenfalls gelöscht.',
      )
    })

    it('shows the first-use empty state and keeps Add in the grid toolbar after the last delete', async () => {
      const server = serve([base], [])
      const { user } = page((operation) => {
        if (operation === DELETE) {
          server.trigger()
          return { data: { deleteActivity: 'activity-1' } }
        }
        return server.handler(operation)
      })
      await clickRowAction('16.10.2026', 'Löschen')
      await user.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Löschen' }),
      )

      expect(await screen.findByRole('grid')).toBeInTheDocument()
      expect(rowCount()).toBe(0)
      expect(screen.getByRole('button', { name: 'Aktivität erfassen' })).toBeInTheDocument()
    })
  })

  describe('creating', () => {
    const created: Activity = {
      ...base,
      id: 'activity-3',
      date: '2026-10-20T06:00:00Z',
      type: gravelType,
      time: 3600,
      distance: 30,
      description: null,
      bike: canyon,
    }

    const creating = (before: Activity[], after: Activity[], latest?: Activity) => {
      const server = serve(before, after, latest)
      return (operation: string) => {
        if (operation === CREATE) {
          server.trigger()
          return { data: { createActivity: created } }
        }
        return server.handler(operation)
      }
    }

    const openAddForm = async (user: ReturnType<typeof page>['user']) => {
      await user.click(await screen.findByRole('button', { name: 'Aktivität erfassen' }))
      return screen.findByRole('dialog', { name: 'Aktivität erfassen' })
    }

    const save = async (user: ReturnType<typeof page>['user'], dialog: HTMLElement) => {
      await user.type(within(dialog).getByRole('textbox', { name: /^Dauer/ }), '1')
      await user.type(within(dialog).getByRole('textbox', { name: /^Distanz/ }), '30')
      await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))
    }

    it('creates nothing until the form is saved with a duration and a distance', async () => {
      const { user, calls } = page(creating([base, second], [created, base, second]))
      const dialog = await openAddForm(user)
      expect(within(dialog).queryByRole('button', { name: 'Löschen' })).not.toBeInTheDocument()

      await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))
      expect(within(dialog).getByRole('textbox', { name: /^Dauer/ })).toHaveAttribute(
        'aria-invalid',
        'true',
      )
      await user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(calls(CREATE)).toHaveLength(0)
      expect(screen.getByRole('button', { name: 'Aktivität erfassen' })).toHaveFocus()
    }, 20000)

    it('creates on save with the latest type, then reloads, keeping filter and order', async () => {
      const { user, calls } = page(
        creating([second, base], [created, second, base], second),
        '/activities?sort=-distance',
      )
      await save(user, await openAddForm(user))

      await waitFor(() => expect(calls(CREATE)).toHaveLength(1))
      expect(calls(CREATE)[0].input).toMatchObject({
        typeId: 'type-gravel',
        time: 3600,
        distance: 30,
        description: null,
        bikeId: null,
        gadgetIds: [],
        tagIds: [],
      })
      expect(await screen.findByText('Aktivität gespeichert.')).toBeInTheDocument()
      await waitFor(() =>
        expect(calls(GRID).at(-1)).toMatchObject({
          first: GRID_PAGE_SIZE,
          order: [{ distance: 'DESC' }, { id: 'DESC' }],
        }),
      )
      await waitFor(() => expect(screen.getByText('3 Aktivitäten')).toBeInTheDocument())
    }, 20000)

    it('says so when the active filters hide the new activity and offers to open it', async () => {
      const { user, calls, router } = page(
        creating([base, second], [base, second]),
        '/activities?from=&type=type-gravel',
      )
      await save(user, await openAddForm(user))

      expect(
        await screen.findByText('Aktivität gespeichert. Die aktiven Filter blenden sie aus.'),
      ).toBeInTheDocument()
      await waitFor(() => expect(calls(GRID).length).toBeGreaterThan(1))
      expect(calls(GRID).at(-1)).toMatchObject({ where: { type: { id: { in: ['type-gravel'] } } } })
      expect(router.state.location.search).toBe('?type=type-gravel&from=')

      await user.click(screen.getByRole('button', { name: 'Öffnen' }))
      expect(
        await screen.findByRole('dialog', { name: 'Aktivität bearbeiten' }),
      ).toBeInTheDocument()
    }, 20000)

    it('can add the first activity from the empty state', async () => {
      const { user, calls } = page(creating([], [created]))
      await save(user, await openAddForm(user))

      await waitFor(() => expect(calls(CREATE)).toHaveLength(1))
      expect(calls(CREATE)[0].input).toMatchObject({ typeId: 'type-road', distance: 30 })
    }, 20000)
  })
})
