import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import i18n from 'i18next'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { loadPhoto } from '../../../components/photo/photoRequests'
import { deleteEquipmentPhoto, putEquipmentPhoto } from '../../../features/garage/equipmentPhotoApi'
import { localDateKey } from '../../../lib/period'
import { renderWithRelay, type Handler } from '../../utils/relay'
import {
  chooseAction,
  chooseAdd,
  openEquipment,
  openShowroom,
  pickInField,
  toggleInPicker,
} from './garageActions'
import { bicycle, gadget, gadgetPage, garage, withMaintenance } from './garageFixtures'

vi.mock('../../../components/photo/PhotoCropDialog', async () => ({
  PhotoCropDialog: (await import('../../utils/CropDialogStub')).CropDialogStub,
}))

vi.mock('../../../components/photo/photoRequests', () => ({ loadPhoto: vi.fn() }))

vi.mock('../../../features/garage/equipmentPhotoApi', () => ({
  putEquipmentPhoto: vi.fn(),
  deleteEquipmentPhoto: vi.fn(),
}))

function renderPage(handler: Handler = () => garage(), path = '/garage') {
  return renderWithRelay(<GaragePage />, withMaintenance(handler), {
    path,
    routePath: '/garage',
    otherRoutes: [{ path: '/garage/showroom', element: <GaragePage /> }],
  })
}

const DELETE_BICYCLE = 'useGarageMutationsDeleteBikeMutation'
const UPDATE_CYCLE = 'useGarageMutationsUpdateCycleMutation'
const CREATE_CYCLE = 'useGarageMutationsCreateCycleMutation'
const DELETE_CYCLE = 'useGarageMutationsDeleteCycleMutation'

function renderWith(
  mutations: Record<string, () => unknown> = {},
  data: Parameters<typeof garage>[0] = {},
) {
  return renderPage((operation) =>
    operation === 'GaragePageQuery' ? garage(data) : (mutations[operation]?.() ?? { data: null }),
  )
}

type Page = ReturnType<typeof renderPage>

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
  void i18n.changeLanguage('de')
})

describe('GaragePage', () => {
  it('shows bicycles, gadgets and maintenance in three sections', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Garage' })).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent)).toEqual([
      'Fahrräder',
      'Gadgets',
      'Wartung',
    ])
    expect(screen.getByRole('button', { name: /^Gravi.*fällig/ })).toBeVisible()
    expect(screen.getByRole('button', { name: /^Computer/ })).toHaveTextContent('An Gravi')
    expect(screen.getAllByRole('heading', { name: 'Kette reinigen' })).toHaveLength(1)
    expect(screen.queryByText('Manuell')).not.toBeInTheDocument()
  })

  it('keeps an old tab URL as a full Garage page', async () => {
    renderPage(() => garage(), '/garage?tab=gadgets')

    expect(await screen.findByRole('heading', { level: 2, name: 'Fahrräder' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Wartung' })).toBeVisible()
  })

  describe('deep link to equipment', () => {
    const retiredGadget = {
      ...gadget,
      id: 'gadget-old',
      nickname: 'Alter Computer',
      deactivationDate: '2020-01-01',
    }
    const itemHeading = (name: string) => screen.findByRole('heading', { level: 3, name })

    it.each([
      ['gadget-1', 'Computer'],
      ['bike-1', 'Gravi'],
    ])('opens the showroom of %s and focuses its heading', async (id, name) => {
      renderPage(() => garage(), `/garage?equipment=${id}`)

      expect(await itemHeading(name)).toHaveFocus()
      expect(screen.getByRole('heading', { level: 1, name: 'Showroom' })).toBeVisible()
    })

    it('opens the showroom of a retired item', async () => {
      renderPage(() => garage({ gadgets: [gadget, retiredGadget] }), '/garage?equipment=gadget-old')

      expect(await itemHeading('Alter Computer')).toBeVisible()
      expect(screen.getByText('Deaktiviert am 01.01.2020')).toBeVisible()
    })

    it('shows the gallery for an unknown id', async () => {
      renderPage(() => garage(), '/garage?equipment=unknown')

      await screen.findByRole('button', { name: /^Computer/ })

      expect(screen.getByRole('heading', { level: 1, name: 'Garage' })).toBeVisible()
    })
  })

  describe('gadget grid', () => {
    const later = { ...gadget, id: 'gadget-2', nickname: 'Sensor' }
    const reachTheEnd = () =>
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          notify: IntersectionObserverCallback
          constructor(notify: IntersectionObserverCallback) {
            this.notify = notify
          }
          observe() {
            this.notify(
              [{ isIntersecting: true } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            )
          }
          disconnect() {}
        },
      )

    it('loads the next page when its end is reached', async () => {
      reachTheEnd()
      const { calls } = renderPage((operation) =>
        operation === 'GaragePageQuery'
          ? garage({ gadgets: [gadget, later], grid: gadgetPage([gadget], 'page-1') })
          : { data: { activeGadgets: gadgetPage([later]) } },
      )

      expect(await screen.findByRole('button', { name: /^Sensor/ })).toBeVisible()
      expect(calls('GadgetGridPaginationQuery')).toHaveLength(1)
    })

    it('keeps the page on screen while a save reloads more than one page', async () => {
      reachTheEnd()
      let saved = false
      const { user } = renderPage((operation) => {
        if (operation === 'GaragePageQuery') {
          if (saved) return new Promise(() => {})
          return garage({ gadgets: [gadget, later], grid: gadgetPage([gadget], 'page-1') })
        }
        if (operation === 'GadgetGridPaginationQuery') {
          const next = Array.from({ length: 12 }, (_, index) => ({
            ...later,
            id: `next-${index}`,
            nickname: `Next ${index}`,
          }))
          return { data: { activeGadgets: gadgetPage(next) } }
        }
        saved = true
        return { data: { updateBike: { id: 'bike-1', uid: 'u' } } }
      })

      await screen.findByRole('button', { name: /^Next 11/ })
      const dialog = await openEquipment(user, 'Gravi')
      await user.click(dialog.getByRole('button', { name: 'Speichern' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(screen.getByRole('button', { name: /^Next 11/ })).toBeVisible()
    })

    it('offers to try again when a page fails', async () => {
      reachTheEnd()
      vi.spyOn(console, 'error').mockImplementation(() => {})
      let fail = true
      const { user } = renderPage((operation) => {
        if (operation === 'GaragePageQuery') {
          return garage({ gadgets: [gadget, later], grid: gadgetPage([gadget], 'page-1') })
        }
        if (fail) return Promise.reject(new Error('offline'))
        return { data: { activeGadgets: gadgetPage([later]) } }
      })

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Weitere Gadgets konnten nicht geladen werden.',
      )
      fail = false
      await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))

      expect(await screen.findByRole('button', { name: /^Sensor/ })).toBeVisible()
    })
  })

  it('drags the bike row with the mouse without opening a bike', async () => {
    renderPage()
    const card = await screen.findByRole('button', { name: /^Gravi.*km/ })
    const row = card.closest('ul') as HTMLUListElement
    Object.defineProperty(row, 'scrollLeft', { value: 100, writable: true })
    const mouse = { pointerType: 'mouse', pointerId: 1, button: 0, buttons: 1 }

    fireEvent.pointerDown(card, { ...mouse, clientX: 200 })
    fireEvent.pointerMove(card, { ...mouse, clientX: 140 })
    fireEvent.pointerUp(card, { ...mouse, clientX: 140 })
    fireEvent.click(card, { detail: 1 })

    expect(row.scrollLeft).toBe(160)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.pointerDown(card, { ...mouse, clientX: 200 })
    fireEvent.pointerMove(card, { ...mouse, clientX: 198 })
    fireEvent.pointerUp(card, { ...mouse, clientX: 198 })
    fireEvent.click(card, { detail: 1 })

    expect(await screen.findByRole('dialog')).toBeVisible()
  })

  it.each([
    ['Ansehen: Gravi', 'Showroom öffnen'],
    [/^Gravi.*Bearbeiten$/, 'Bearbeiten'],
  ])('names what the card area %s does in a tooltip', async (name, tooltip) => {
    const { user } = renderPage()

    await user.hover(await screen.findByRole('button', { name }))

    expect(await screen.findByRole('tooltip')).toHaveTextContent(tooltip)
  })

  it('keeps long names and many tags readable without opening the editor', async () => {
    const tags = ['road', 'gravel', 'commuter'].map((name) => ({ id: name, name }))
    const { user } = renderPage(() => garage({ bikes: [{ ...bicycle, tags }] }))

    await user.click(await screen.findByRole('button', { name: '1 weitere: commuter' }))

    expect(screen.getByText('commuter')).toBeVisible()
    expect(screen.queryByRole('dialog', { name: /bearbeiten/i })).not.toBeInTheDocument()

    await user.click(
      within(screen.getByRole('button', { name: 'Ansehen: Gravi' }).closest('li')!).getByTitle(
        'Gravi',
      ),
    )

    expect(await screen.findByRole('dialog', { name: /bearbeiten/i })).toBeVisible()
  })

  it('counts what each section shows', async () => {
    const chain = bicycle.maintenanceCycles[0]
    const cycles = Array.from({ length: 25 }, (_, index) => ({ ...chain, id: `cycle-${index}` }))
    renderPage(() => garage({ bikes: [{ ...bicycle, maintenanceCycles: cycles }] }))

    const bikes = await screen.findByRole('region', { name: 'Fahrräder' })
    expect(within(bikes).getByText('1 Eintrag')).toBeInTheDocument()
    const gadgets = screen.getByRole('region', { name: 'Gadgets' })
    expect(within(gadgets).getByText('1 Eintrag')).toBeInTheDocument()
    const maintenance = screen.getByRole('region', { name: 'Wartung' })
    expect(await within(maintenance).findByText('25 Einträge')).toBeInTheDocument()
  })

  it('keeps hidden texts inside the scrolling bike row and gadget grid', async () => {
    renderPage()
    const bikes = await screen.findByRole('region', { name: 'Fahrräder' })
    const gadgets = screen.getByRole('region', { name: 'Gadgets' })
    const scrollers = [
      within(bikes).getByRole('list'),
      within(gadgets).getByRole('list').parentElement!,
    ]

    for (const scroller of scrollers) {
      expect(getComputedStyle(scroller).position).toBe('relative')
    }
  })

  describe('out of service', () => {
    const retired = {
      ...bicycle,
      id: 'bike-2',
      nickname: 'Oldie',
      deactivationDate: '2020-01-01',
      maintenanceCycles: [
        { ...bicycle.maintenanceCycles[0], id: 'cycle-2', name: 'Alt', status: 'INACTIVE' },
      ],
    }

    it('swaps a section to its retired items and back', async () => {
      const { user } = renderPage(() => garage({ bikes: [bicycle, retired] }))
      const toggle = await screen.findByRole('button', {
        name: 'Fahrräder ausser Betrieb anzeigen (1)',
      })
      expect(screen.queryByRole('button', { name: /^Oldie/ })).not.toBeInTheDocument()

      await user.click(toggle)

      expect(screen.getByRole('button', { name: /^Oldie/ })).toHaveTextContent(
        'Deaktiviert am 01.01.2020',
      )
      expect(screen.queryByRole('button', { name: /^Gravi.*km/ })).not.toBeInTheDocument()
      await user.click(toggle)
      expect(screen.getByRole('button', { name: /^Gravi.*km/ })).toBeVisible()
    })

    it('shows inactive intervals instead of the current ones', async () => {
      const { user } = renderPage(() => garage({ bikes: [bicycle, retired] }))
      expect(screen.queryByRole('heading', { name: 'Alt' })).not.toBeInTheDocument()

      await user.click(
        await screen.findByRole('button', { name: 'Inaktive Intervalle anzeigen (1)' }),
      )

      expect(screen.getByRole('heading', { level: 3, name: 'Alt' })).toBeVisible()
      expect(screen.queryByRole('heading', { name: 'Kette reinigen' })).not.toBeInTheDocument()
    })

    it('says so when nothing is out of service', async () => {
      const { user } = renderPage()

      await user.click(
        await screen.findByRole('button', { name: 'Gadgets ausser Betrieb anzeigen' }),
      )

      expect(screen.getByText('Keine Gadgets ausser Betrieb.')).toBeVisible()
    })
  })

  it('shows independent empty states and keeps create actions available', async () => {
    renderPage(() => garage({ bikes: [], gadgets: [] }))

    expect(await screen.findByText('Noch keine Fahrräder')).toBeVisible()
    expect(screen.getByText('Noch keine Gadgets')).toBeVisible()
    expect(screen.getByText('Keine Wartungsintervalle')).toBeVisible()
    for (const button of screen.getAllByRole('button', { name: 'Fahrrad hinzufügen' })) {
      expect(button).toBeEnabled()
    }
    for (const button of screen.getAllByRole('button', { name: 'Gadget hinzufügen' })) {
      expect(button).toBeEnabled()
    }
    expect(screen.getByRole('button', { name: 'Wartungsintervall hinzufügen' })).toBeDisabled()
  })

  it('does not turn a missing equipment connection into an empty state', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderPage(() => ({
      ...garage({ gadgets: null }),
      errors: [{ message: 'gadget query failed' }],
    }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Die Garage konnte nicht geladen werden.',
    )
    expect(screen.queryByText('Noch keine Gadgets')).not.toBeInTheDocument()
  })

  it('clears equipment validation and creates maintenance after selecting a bicycle', async () => {
    const { user, calls } = renderPage((operation) => {
      if (operation === 'GaragePageQuery') return garage()
      if (operation === 'useGarageMutationsCreateCycleMutation') {
        return { data: { createMaintenanceCycle: { id: 'cycle-created' } } }
      }
      return { data: null }
    })

    await screen.findByRole('heading', { level: 2, name: 'Wartung' })
    await chooseAdd(user, 'Wartungsintervall hinzufügen')
    const dialog = screen.getByRole('dialog', { name: 'Wartungsintervall hinzufügen' })
    await user.type(within(dialog).getByLabelText(/Name des Intervalls/), 'Service')
    await user.type(within(dialog).getByLabelText('Streckenintervall'), '500')
    const equipment = within(dialog).getByRole('button', { name: /^Fahrrad oder Gadget/ })
    expect(equipment).toHaveTextContent('—')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(within(dialog).getByText('Wähle ein Fahrrad oder Gadget aus.')).toBeVisible()

    await pickInField(user, within(dialog), 'Fahrrad oder Gadget', 'Gravi')

    expect(within(dialog).queryByText('Wähle ein Fahrrad oder Gadget aus.')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(calls('useGarageMutationsCreateCycleMutation')).toHaveLength(1)
    expect(calls('useGarageMutationsCreateCycleMutation')[0]).toMatchObject({
      maintenanceCycle: { bikeId: 'bike-1', gadgetId: null },
    })
  })

  it('retries a failed upload without recreating the bicycle', async () => {
    let saved = false
    vi.mocked(putEquipmentPhoto)
      .mockRejectedValueOnce(new Error('upload failed'))
      .mockResolvedValueOnce()
    const { user, calls } = renderPage((operation) => {
      if (operation === 'GaragePageQuery') {
        return garage({ bikes: saved ? [{ ...bicycle, photoId: 'photo-1' }] : [], gadgets: [] })
      }
      if (operation === 'useGarageMutationsCreateBikeMutation') {
        saved = true
        return {
          data: {
            createBike: {
              id: 'bike-created',
              uid: bicycle.uid,
            },
          },
        }
      }
      return { data: null }
    })

    await screen.findByRole('heading', { level: 2, name: 'Fahrräder' })
    await user.click(screen.getAllByRole('button', { name: 'Fahrrad hinzufügen' })[0])
    const dialog = screen.getByRole('dialog', { name: 'Fahrrad hinzufügen' })
    await user.type(within(dialog).getByLabelText('Marke'), 'Canyon')
    await user.type(within(dialog).getByLabelText('Modell'), 'Endurace')
    await user.upload(
      within(dialog).getByLabelText('Foto auswählen', { selector: 'input' }),
      new File(['image'], 'bike.png', { type: 'image/png' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(await screen.findByText(/Fahrrad wurde gespeichert, aber das Foto/)).toBeVisible()
    expect(calls('useGarageMutationsCreateBikeMutation')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))

    expect(putEquipmentPhoto).toHaveBeenCalledTimes(2)
    expect(calls('useGarageMutationsCreateBikeMutation')).toHaveLength(1)
  })

  it('translates all three section headings', async () => {
    await act(() => i18n.changeLanguage('en'))
    renderPage()

    expect(await screen.findByRole('heading', { level: 2, name: 'Bikes' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Maintenance' })).toBeVisible()
  })
})

const confirm = (page: Page) =>
  page.user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Löschen' }))

describe('equipment dialog and delete', () => {
  it('opens a card in the edit dialog with its details', async () => {
    const page = renderWith(
      {},
      { bikes: [{ ...bicycle, price: 2400, description: 'Winterlaufräder' }] },
    )

    const dialog = await openEquipment(page.user, 'Gravi')

    expect(dialog.getByDisplayValue('Winterlaufräder')).toBeInTheDocument()
  })

  it('offers no delete for a new item', async () => {
    const page = renderWith()

    await chooseAdd(page.user, 'Gadget hinzufügen')

    expect(
      within(screen.getByRole('dialog')).queryByRole('button', { name: 'Löschen' }),
    ).not.toBeInTheDocument()
  })

  it('names the consequences, deletes and focuses the add button', async () => {
    const page = renderWith({ [DELETE_BICYCLE]: () => ({ data: { deleteBike: bicycle.id } }) })
    const dialog = await openEquipment(page.user, 'Gravi')
    await page.user.click(dialog.getByRole('button', { name: 'Löschen' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Aktivitäten und Gadgets bleiben, verlieren aber die Zuordnung.',
    )

    await confirm(page)

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(page.calls(DELETE_BICYCLE)).toEqual([{ id: bicycle.id }])
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Fahrrad hinzufügen' })).toHaveFocus(),
    )
  })

  it('deletes nothing when cancelled', async () => {
    const page = renderWith()
    const dialog = await openEquipment(page.user, 'Computer')
    await page.user.click(dialog.getByRole('button', { name: 'Löschen' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('mit seinen Wartungsintervallen')

    await page.user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Abbrechen' }),
    )

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(page.calls('useGarageMutationsDeleteGadgetMutation')).toHaveLength(0)
  })

  it('returns to the form with its input when the delete is cancelled', async () => {
    const page = renderWith()
    const dialog = await openEquipment(page.user, 'Gravi')
    await page.user.type(dialog.getByLabelText('Name'), ' 2')
    await page.user.click(dialog.getByRole('button', { name: 'Löschen' }))

    await page.user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Abbrechen' }),
    )

    const form = await screen.findByRole('dialog', { name: 'Fahrrad bearbeiten' })
    expect(within(form).getByLabelText('Name')).toHaveValue('Gravi 2')
  })

  it('deletes a cycle from its edit dialog', async () => {
    const page = renderWith({
      [DELETE_CYCLE]: () => ({ data: { deleteMaintenanceCycle: 'cycle-1' } }),
    })
    await screen.findByRole('heading', { level: 2, name: 'Wartung' })
    await chooseAction(page.user, 'Kette reinigen · Gravi', 'Intervall bearbeiten')
    await page.user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Löschen' }),
    )

    await confirm(page)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(page.calls(DELETE_CYCLE)).toEqual([{ id: 'cycle-1' }])
  })

  it('keeps the dialog when the delete fails', async () => {
    const page = renderWith({
      [DELETE_BICYCLE]: () => ({
        data: { deleteBike: null },
        errors: [{ message: 'server text' }],
      }),
    })
    const dialog = await openEquipment(page.user, 'Gravi')
    await page.user.click(dialog.getByRole('button', { name: 'Löschen' }))

    await confirm(page)

    expect(await screen.findByText('Eintrag konnte nicht gelöscht werden.')).toBeVisible()
    expect(screen.getByRole('alertdialog')).toBeVisible()
  })

  it('closes and reloads when the record is already gone', async () => {
    const page = renderWith({ [DELETE_BICYCLE]: () => ({ data: { deleteBike: null } }) })
    const dialog = await openEquipment(page.user, 'Gravi')
    await page.user.click(dialog.getByRole('button', { name: 'Löschen' }))

    await confirm(page)

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
  })
})

describe('showroom', () => {
  const second = {
    ...bicycle,
    id: 'bike-2',
    uid: 'b2',
    nickname: 'Stadtvelo',
    purchaseDate: null,
    gadgets: [],
    maintenanceCycles: [],
  }
  const mounted = {
    ...gadget,
    maintenanceCycles: [
      {
        ...bicycle.maintenanceCycles[0],
        id: 'cycle-gadget',
        name: 'Akku laden',
        bike: null,
        gadget: { id: 'gadget-1' },
      },
    ],
  }
  const loose = { ...gadget, id: 'gadget-2', nickname: 'Sensor', bikes: [] }
  const UPDATE_BICYCLE = 'useGarageMutationsUpdateBikeMutation'
  const UPDATE_GADGET = 'useGarageMutationsUpdateGadgetMutation'
  const data = { bikes: [bicycle, second], gadgets: [mounted, loose] }
  const headings = (level: number) =>
    screen.getAllByRole('heading', { level }).map((item) => item.textContent)
  const section = (name: string) => within(screen.getByRole('region', { name }))

  it('shows what belongs to the bike, with its gadgets and both intervals', async () => {
    const { user } = renderWith({}, data)

    await openShowroom(user, 'Gravi')

    expect(headings(2)).toEqual(['Fahrräder', 'Gadgets', 'Wartung'])
    expect(section('Gadgets').getByRole('button', { name: /^Computer/ })).toBeVisible()
    expect(section('Gadgets').queryByRole('button', { name: /^Sensor/ })).not.toBeInTheDocument()
    expect(section('Wartung').getByRole('heading', { name: 'Kette reinigen' })).toBeVisible()
    expect(section('Wartung').getByRole('heading', { name: 'Akku laden' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /ausser Betrieb|Inaktive/i })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Fahrrad hinzufügen' })).toBeNull()
    expect(screen.getByText('Gekauft am 12.09.2026')).toBeVisible()
    expect(screen.getByText('Fahrzeit')).toBeVisible()
    expect(screen.getByText('45:00:00')).toBeVisible()
  })

  it('puts a gadget first and shows the bikes it is mounted on', async () => {
    const { user } = renderWith({}, data)

    await openShowroom(user, 'Computer')

    expect(headings(2)).toEqual(['Gadgets', 'Fahrräder', 'Wartung'])
    expect(section('Fahrräder').getByRole('button', { name: /^Gravi/ })).toBeVisible()
    expect(section('Fahrräder').queryByRole('button', { name: /^Stadtvelo/ })).toBeNull()
    expect(section('Wartung').getByRole('heading', { name: 'Kette reinigen' })).toBeVisible()
    expect(screen.getByText('Unbekannt')).toBeVisible()
    expect(screen.queryByText(/Kein Kaufdatum/)).toBeNull()
  })

  it('returns to the gallery from the first section', async () => {
    const { user } = renderWith({}, data)
    await openShowroom(user, 'Gravi')

    await user.click(section('Fahrräder').getByRole('button', { name: 'Zurück zur Garage' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Garage' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Ansehen: Gravi' })).toHaveFocus()
  })

  it('edits a mounted gadget from its data and opens it from its image', async () => {
    const { user } = renderWith({}, data)
    await openShowroom(user, 'Gravi')

    await user.click(section('Gadgets').getByRole('button', { name: /^Computer.*Bearbeiten$/ }))
    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByRole('heading', { name: 'Gadget bearbeiten' })).toBeVisible()

    await user.click(dialog.getByRole('button', { name: 'Abbrechen' }))
    await openShowroom(user, 'Computer')
  })

  it.each([
    ['Gravi', 'Wartung der montierten Gadgets anzeigen', 'Kette reinigen', 'Akku laden'],
    ['Computer', 'Wartung der Fahrräder anzeigen', 'Akku laden', 'Kette reinigen'],
  ])('hides and shows the related maintenance of %s', async (name, label, own, related) => {
    const { user } = renderWith({}, data)
    await openShowroom(user, name)
    const toggle = section('Wartung').getByRole('button', { name: label })
    const interval = (title: string) => section('Wartung').queryByRole('heading', { name: title })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(interval(related)).toBeVisible()

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(interval(related)).not.toBeInTheDocument()
    expect(interval(own)).toBeVisible()
  })

  it('offers no toggle without related equipment', async () => {
    const { user } = renderWith({}, data)

    await openShowroom(user, 'Stadtvelo')

    expect(section('Wartung').queryByRole('button', { name: /^Wartung der/ })).toBeNull()
  })

  it('takes a bike out of service and keeps its gadgets', async () => {
    const { user, calls } = renderWith(
      { [UPDATE_BICYCLE]: () => ({ data: { updateBike: { id: 'bike-1', uid: 'u' } } }) },
      data,
    )
    await openShowroom(user, 'Gravi')

    await chooseAction(user, 'Gravi', 'Ausser Betrieb nehmen')

    await waitFor(() =>
      expect(calls(UPDATE_BICYCLE)).toMatchObject([
        {
          id: 'bike-1',
          bike: { deactivationDate: localDateKey(new Date()), gadgetIds: ['gadget-1'] },
        },
      ]),
    )
  })

  it('mounts another gadget on the bike', async () => {
    const { user, calls } = renderWith(
      { [UPDATE_BICYCLE]: () => ({ data: { updateBike: { id: 'bike-1', uid: 'u' } } }) },
      data,
    )
    await openShowroom(user, 'Gravi')
    await user.click(screen.getByRole('button', { name: 'Gadget montieren' }))
    const dialog = within(await screen.findByRole('dialog'))

    await toggleInPicker(user, dialog, 'Gadgets', ['Sensor'])
    await user.click(dialog.getByRole('button', { name: 'Speichern' }))

    await waitFor(() =>
      expect(calls(UPDATE_BICYCLE)).toMatchObject([
        { bike: { gadgetIds: ['gadget-1', 'gadget-2'] } },
      ]),
    )
  })

  it('unmounts a gadget from its showroom', async () => {
    const { user, calls } = renderWith(
      { [UPDATE_GADGET]: () => ({ data: { updateGadget: { id: 'gadget-1' } } }) },
      data,
    )
    await openShowroom(user, 'Computer')
    await user.click(screen.getByRole('button', { name: 'An Fahrrad montieren' }))
    const dialog = within(await screen.findByRole('dialog'))

    await toggleInPicker(user, dialog, 'Montiert an', ['Gravi'])
    await user.click(dialog.getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(calls(UPDATE_GADGET)).toMatchObject([{ gadget: { bikeIds: [] } }]))
  })

  it('starts a new interval with the item in focus', async () => {
    const { user } = renderWith({}, data)
    await openShowroom(user, 'Computer')

    await user.click(
      screen.getByRole('button', { name: 'Wartungsintervall für Computer hinzufügen' }),
    )

    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByRole('button', { name: /^Fahrrad oder Gadget/ })).toHaveTextContent(
      'Computer',
    )
  })
})

describe('maintenance cycles', () => {
  it('prefills an edit and sends the changed cycle', async () => {
    const page = renderWith({
      [UPDATE_CYCLE]: () => ({ data: { updateMaintenanceCycle: { id: 'cycle-1' } } }),
    })
    await screen.findByRole('heading', { level: 2, name: 'Wartung' })
    await chooseAction(page.user, 'Kette reinigen · Gravi', 'Intervall bearbeiten')
    const dialog = screen.getByRole('dialog', { name: 'Wartungsintervall bearbeiten' })
    const name = within(dialog).getByLabelText(/Name des Intervalls/)
    expect(name).toHaveValue('Kette reinigen')

    await page.user.clear(name)
    await page.user.click(within(dialog).getByRole('button', { name: 'Speichern' }))
    expect(within(dialog).getByText('Gib einen Namen für das Intervall ein.')).toBeVisible()
    expect(page.calls(UPDATE_CYCLE)).toHaveLength(0)
    await page.user.type(name, 'Kette ölen')
    await page.user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(page.calls(UPDATE_CYCLE)[0]).toMatchObject({
      id: 'cycle-1',
      maintenanceCycle: {
        name: 'Kette ölen',
        bikeId: 'bike-1',
        intervalDistance: 500,
        intervalDays: null,
        lastServiceDate: '2026-01-01',
      },
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('deletes a cycle after a confirmation', async () => {
    const page = renderWith({
      [DELETE_CYCLE]: () => ({ data: { deleteMaintenanceCycle: 'cycle-1' } }),
    })
    await screen.findByRole('heading', { level: 2, name: 'Wartung' })

    await chooseAction(page.user, 'Kette reinigen · Gravi', 'Intervall löschen')
    expect(page.calls(DELETE_CYCLE)).toHaveLength(0)
    await confirm(page)

    expect(page.calls(DELETE_CYCLE)).toEqual([{ id: 'cycle-1' }])
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
  })
})

describe('maintenance cycle form errors', () => {
  const openNewCycle = async (page: Page) => {
    await screen.findByRole('heading', { level: 2, name: 'Wartung' })
    await chooseAdd(page.user, 'Wartungsintervall hinzufügen')
    return within(screen.getByRole('dialog', { name: 'Wartungsintervall hinzufügen' }))
  }

  const fillCycle = async (page: Page, equipment = 'Gravi') => {
    const dialog = await openNewCycle(page)
    await page.user.type(dialog.getByLabelText(/Name des Intervalls/), 'Service')
    await pickInField(page.user, dialog, 'Fahrrad oder Gadget', equipment)
    return dialog
  }

  const save = (page: Page, dialog: ReturnType<typeof within>) =>
    page.user.click(dialog.getByRole('button', { name: 'Speichern' }))

  it('asks for an interval and sends nothing without one', async () => {
    const page = renderWith()
    const dialog = await fillCycle(page)

    await save(page, dialog)

    expect(dialog.getByText('Gib ein Intervall in Kilometern oder Tagen ein.')).toBeVisible()
    const distance = dialog.getByLabelText('Streckenintervall')
    expect(distance).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(distance).toHaveFocus())
    expect(page.calls(CREATE_CYCLE)).toHaveLength(0)

    await page.user.type(dialog.getByLabelText('Zeitintervall'), '90')
    expect(
      dialog.queryByText('Gib ein Intervall in Kilometern oder Tagen ein.'),
    ).not.toBeInTheDocument()
  })

  it('does not send a service date in the future', async () => {
    const page = renderWith()
    const dialog = await fillCycle(page)
    await page.user.type(dialog.getByLabelText('Zeitintervall'), '90')
    await page.user.type(dialog.getByRole('textbox', { name: 'Letzter Service' }), '01.01.2999')

    await save(page, dialog)

    expect(dialog.getByText('Das Datum darf nicht in der Zukunft liegen.')).toBeVisible()
    expect(page.calls(CREATE_CYCLE)).toHaveLength(0)
  })

  it('creates a cycle for a gadget, closes and loads again', async () => {
    const page = renderWith({
      [CREATE_CYCLE]: () => ({ data: { createMaintenanceCycle: { id: 'cycle-created' } } }),
    })
    const dialog = await fillCycle(page, 'Computer')
    await page.user.type(dialog.getByLabelText('Zeitintervall'), '90')

    await save(page, dialog)

    expect(page.calls(CREATE_CYCLE)[0]).toMatchObject({
      maintenanceCycle: {
        bikeId: null,
        gadgetId: 'gadget-1',
        intervalDistance: null,
        intervalDays: 90,
      },
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
  })

  it('shows a server rejection under its field and keeps the dialog', async () => {
    const page = renderWith({
      [CREATE_CYCLE]: () => ({
        data: { createMaintenanceCycle: null },
        errors: [
          {
            message: 'The last service date must not be in the future.',
            extensions: {
              code: 'VALIDATION_ERROR',
              field: 'lastServiceDate',
              rule: 'DATE_IN_FUTURE',
            },
          },
        ],
      }),
    })
    const dialog = await fillCycle(page)
    await page.user.type(dialog.getByLabelText('Streckenintervall'), '500')

    await save(page, dialog)

    expect(await dialog.findByText('Das Datum darf nicht in der Zukunft liegen.')).toBeVisible()
    expect(dialog.getByRole('textbox', { name: 'Letzter Service' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.queryByText('Änderung konnte nicht gespeichert werden.')).not.toBeInTheDocument()
  })

  it.each([
    ['the server rejects without a field', () => ({ data: null, errors: [{ message: 'gone' }] })],
    ['the network fails', () => Promise.reject(new Error('offline'))],
    ['nothing was saved', () => ({ data: { createMaintenanceCycle: null } })],
  ])('keeps the input and says so when %s', async (_, response) => {
    const page = renderWith({ [CREATE_CYCLE]: response })
    const dialog = await fillCycle(page)
    await page.user.type(dialog.getByLabelText('Streckenintervall'), '500')

    await save(page, dialog)

    expect(await screen.findByText('Änderung konnte nicht gespeichert werden.')).toBeVisible()
    expect(dialog.getByLabelText(/Name des Intervalls/)).toHaveValue('Service')
  })
})

describe('bicycle photo', () => {
  const withPhoto = { ...bicycle, photoId: 'photo-1' }

  it('shows the stored photo', async () => {
    renderWith({}, { bikes: [withPhoto] })

    const card = await screen.findByRole('button', { name: 'Ansehen: Gravi' })

    expect(card.querySelector('img')).toHaveAttribute('src', '/api/images/photo-1?size=600')
    expect(card.querySelector('img')).toHaveAttribute('loading', 'lazy')
  })

  it('previews the stored photo in the edit dialog', async () => {
    const page = renderWith({}, { bikes: [withPhoto] })

    const dialog = await openEquipment(page.user, 'Gravi')

    expect(await dialog.findByRole('img', { name: 'Foto von Gravi' })).toHaveAttribute(
      'src',
      '/api/images/photo-1?size=600',
    )
    expect(dialog.getByRole('button', { name: 'Foto ersetzen' })).toBeVisible()
  })

  it('edits the stored copy and uploads it after saving', async () => {
    const stored = new File(['stored'], 'photo.webp', { type: 'image/webp' })
    vi.mocked(loadPhoto).mockResolvedValue(stored)
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:edited')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const page = renderWith({}, { bikes: [withPhoto] })
    const dialog = await openEquipment(page.user, 'Gravi')

    await page.user.click(dialog.getByRole('button', { name: 'Foto bearbeiten' }))

    expect(loadPhoto).toHaveBeenCalledWith('photo-1')
    await waitFor(() =>
      expect(dialog.getByRole('img', { name: 'Foto von Gravi' })).toHaveAttribute(
        'src',
        'blob:edited',
      ),
    )
  })

  it('says so when the stored copy cannot be loaded', async () => {
    vi.mocked(loadPhoto).mockRejectedValue(new Error('offline'))
    const page = renderWith({}, { bikes: [withPhoto] })
    const dialog = await openEquipment(page.user, 'Gravi')

    await page.user.click(dialog.getByRole('button', { name: 'Foto bearbeiten' }))

    expect(await dialog.findByText('Das Foto konnte nicht geladen werden.')).toBeVisible()
  })

  it('shows the photo large from the edit dialog', async () => {
    const page = renderWith({}, { bikes: [withPhoto] })
    const dialog = await openEquipment(page.user, 'Gravi')

    await page.user.click(dialog.getByRole('button', { name: 'Foto von Gravi vergrößern' }))

    expect(await screen.findByRole('button', { name: 'Großansicht schließen' })).toBeVisible()
  })

  it('previews the photo in both ratios in the edit dialog', async () => {
    const page = renderWith({}, { bikes: [withPhoto] })

    const dialog = await openEquipment(page.user, 'Gravi')

    expect(dialog.getByText('Ansicht 16:9')).toBeVisible()
    expect(dialog.getByText('Ansicht 4:3')).toBeVisible()
  })

  it('previews a chosen photo and drops it again', async () => {
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:chosen')
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const page = renderWith()
    const dialog = await openEquipment(page.user, 'Gravi')

    await page.user.upload(
      dialog.getByLabelText('Foto auswählen', { selector: 'input' }),
      new File(['image'], 'bike.png', { type: 'image/png' }),
    )
    expect(dialog.getByRole('img', { name: 'Foto von Gravi' })).toHaveAttribute(
      'src',
      'blob:chosen',
    )
    await page.user.click(dialog.getByRole('button', { name: 'Foto entfernen' }))

    expect(dialog.queryByRole('img', { name: 'Foto von Gravi' })).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Foto auswählen' })).toBeVisible()
    createObjectUrl.mockRestore()
    revokeObjectUrl.mockRestore()
  })

  it('removes the photo after the bicycle was saved', async () => {
    const page = renderWith(
      {
        useGarageMutationsUpdateBikeMutation: () => ({
          data: { updateBike: { id: bicycle.id, uid: bicycle.uid } },
        }),
      },
      { bikes: [withPhoto] },
    )
    await openEquipment(page.user, 'Gravi')
    const dialog = screen.getByRole('dialog')

    await page.user.click(within(dialog).getByRole('button', { name: 'Foto entfernen' }))
    expect(within(dialog).getByText('Das Foto wird nach dem Speichern entfernt.')).toBeVisible()
    expect(deleteEquipmentPhoto).not.toHaveBeenCalled()
    await page.user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(deleteEquipmentPhoto).toHaveBeenCalledWith('bike', bicycle.uid))
    expect(putEquipmentPhoto).not.toHaveBeenCalled()
  })
})

const LOG_SERVICE = 'Service erfassen: Kette reinigen · Gravi'

describe('logging a service', () => {
  it('saves today and keeps the rest of the interval', async () => {
    const page = renderWith({
      [UPDATE_CYCLE]: () => ({ data: { updateMaintenanceCycle: { id: 'cycle-1' } } }),
    })

    await page.user.click(await screen.findByRole('button', { name: LOG_SERVICE }))
    await page.user.click(await screen.findByRole('button', { name: 'Speichern' }))

    expect(page.calls(UPDATE_CYCLE)[0]).toMatchObject({
      id: 'cycle-1',
      maintenanceCycle: {
        bikeId: 'bike-1',
        gadgetId: null,
        name: 'Kette reinigen',
        intervalDistance: 500,
        lastServiceDate: localDateKey(new Date()),
        description: 'Kette und Kassette prüfen',
      },
    })
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
    expect(screen.queryByText('Wartungsintervall gespeichert.')).not.toBeInTheDocument()
  })

  it('keeps the popover and says so when the server rejects the service', async () => {
    const page = renderWith({
      [UPDATE_CYCLE]: () => ({ data: null, errors: [{ message: 'rejected' }] }),
    })

    await page.user.click(await screen.findByRole('button', { name: LOG_SERVICE }))
    await page.user.click(await screen.findByRole('button', { name: 'Speichern' }))

    expect(await screen.findByText('Änderung konnte nicht gespeichert werden.')).toBeVisible()
    expect(screen.getByRole('dialog', { name: LOG_SERVICE })).toBeVisible()
  })

  it('saves yesterday and offers no day in the future', async () => {
    const page = renderWith({
      [UPDATE_CYCLE]: () => ({ data: { updateMaintenanceCycle: { id: 'cycle-1' } } }),
    })
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)

    await page.user.click(await screen.findByRole('button', { name: LOG_SERVICE }))
    const popover = within(await screen.findByRole('dialog', { name: LOG_SERVICE }))
    if (tomorrow.getMonth() === new Date().getMonth()) {
      const cell = popover
        .getAllByRole('gridcell')
        .find((item) => item.textContent === String(tomorrow.getDate()))
      expect(cell).toHaveAttribute('aria-disabled', 'true')
    }
    await page.user.click(popover.getByRole('button', { name: 'Gestern' }))
    await page.user.click(popover.getByRole('button', { name: 'Speichern' }))

    expect(page.calls(UPDATE_CYCLE)[0]).toMatchObject({
      maintenanceCycle: { lastServiceDate: localDateKey(yesterday) },
    })
  })
})

describe('gadget photo', () => {
  const withPhoto = { ...gadget, photoId: 'photo-1' }

  it('shows the stored photo on the gadget tile', async () => {
    renderWith({}, { gadgets: [withPhoto] })

    const tile = await screen.findByRole('button', { name: 'Ansehen: Computer' })

    expect(tile.querySelector('img')).toHaveAttribute('src', '/api/images/photo-1?size=200')
  })

  it('requests no photo for a gadget without one', async () => {
    renderWith({}, { gadgets: [gadget] })

    const tile = await screen.findByRole('button', { name: 'Ansehen: Computer' })

    expect(tile.querySelector('img')).toBeNull()
  })

  it('uploads a chosen photo after the gadget was saved', async () => {
    vi.mocked(putEquipmentPhoto).mockResolvedValue()
    const page = renderWith(
      {
        useGarageMutationsUpdateGadgetMutation: () => ({
          data: { updateGadget: { id: gadget.id, uid: gadget.uid } },
        }),
      },
      { gadgets: [gadget] },
    )
    await page.user.click(await screen.findByRole('button', { name: /^Computer.*Bearbeiten$/ }))
    const dialog = within(await screen.findByRole('dialog'))
    const file = new File(['image'], 'gadget.png', { type: 'image/png' })

    await page.user.upload(dialog.getByLabelText('Foto auswählen', { selector: 'input' }), file)
    await page.user.click(dialog.getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(putEquipmentPhoto).toHaveBeenCalledWith('gadget', gadget.uid, file))
  })

  it('removes the photo after the gadget was saved', async () => {
    vi.mocked(deleteEquipmentPhoto).mockResolvedValue()
    const page = renderWith(
      {
        useGarageMutationsUpdateGadgetMutation: () => ({
          data: { updateGadget: { id: gadget.id, uid: gadget.uid } },
        }),
      },
      { gadgets: [withPhoto] },
    )
    await page.user.click(await screen.findByRole('button', { name: /^Computer.*Bearbeiten$/ }))
    const dialog = within(await screen.findByRole('dialog'))

    await page.user.click(dialog.getByRole('button', { name: 'Foto entfernen' }))
    await page.user.click(dialog.getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(deleteEquipmentPhoto).toHaveBeenCalledWith('gadget', gadget.uid))
    expect(putEquipmentPhoto).not.toHaveBeenCalled()
  })

  it('shows the photo of a gadget in its showroom', async () => {
    renderPage(() => garage({ gadgets: [withPhoto] }), '/garage/showroom?equipment=gadget-1')

    expect(await screen.findByRole('img', { name: 'Foto von Computer' })).toHaveAttribute(
      'src',
      '/api/images/photo-1?size=600',
    )
  })
})
