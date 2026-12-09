import { act, screen, waitFor, within } from '@testing-library/react'
import i18n from 'i18next'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { deleteBikePhoto, getBikePhoto, putBikePhoto } from '../../../features/garage/bikePhotoApi'
import { localDateKey } from '../../../lib/period'
import { renderWithRelay, type Handler } from '../../utils/relay'
import { chooseAction, chooseAdd } from './garageActions'
import { bicycle, gadget, garage } from './garageFixtures'

vi.mock('../../../features/garage/bikePhotoApi', () => ({
  getBikePhoto: vi.fn().mockResolvedValue(null),
  putBikePhoto: vi.fn(),
  deleteBikePhoto: vi.fn(),
}))

function renderPage(handler: Handler = () => garage(), path = '/garage') {
  return renderWithRelay(<GaragePage />, handler, { path, routePath: '/garage' })
}

const DELETE_BICYCLE = 'useGarageMutationsDeleteBikeMutation'
const UPDATE_CYCLE = 'useGarageMutationsUpdateCycleMutation'
const CREATE_CYCLE = 'useGarageMutationsCreateCycleMutation'
const DELETE_CYCLE = 'useGarageMutationsDeleteCycleMutation'

const detailed = { ...bicycle, price: 2400, description: 'Winterlaufräder' }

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
  it('shows bicycles, gadgets and maintenance together', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Garage' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Fahrräder' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Als Nächstes' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 3, name: 'Gravi' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 3, name: 'Computer' })).toBeVisible()
    expect(screen.getByText('Fällig')).toBeVisible()
    expect(screen.getByText('1 fällig')).toBeVisible()
    expect(screen.getAllByRole('heading', { name: 'Kette reinigen' })).toHaveLength(1)
  })

  it('keeps an old tab URL as a full Garage page', async () => {
    renderPage(() => garage(), '/garage?tab=gadgets')

    expect(await screen.findByRole('heading', { level: 2, name: 'Fahrräder' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Als Nächstes' })).toBeVisible()
  })

  describe('deep link to equipment', () => {
    const retiredGadget = {
      ...gadget,
      id: 'gadget-old',
      nickname: 'Alter Computer',
      deactivationDate: '2020-01-01',
    }
    const highlighted = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('[data-highlighted]')).map((element) =>
        element.getAttribute('data-equipment-id'),
      )

    it('scrolls to and highlights a gadget', async () => {
      const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
      const { container } = renderPage(() => garage(), '/garage?equipment=gadget-1')

      await screen.findByRole('heading', { level: 3, name: 'Computer' })

      expect(highlighted(container)).toEqual(['gadget-1'])
      expect(scroll).toHaveBeenCalled()
      expect(scroll.mock.contexts.at(-1)).toHaveAttribute('data-equipment-id', 'gadget-1')
    })

    it('highlights a bicycle', async () => {
      const { container } = renderPage(() => garage(), '/garage?equipment=bike-1')

      await screen.findByRole('heading', { level: 3, name: 'Gravi' })

      expect(highlighted(container)).toEqual(['bike-1'])
    })

    it('opens the retired items for a retired target', async () => {
      const { container } = renderPage(
        () => garage({ gadgets: [gadget, retiredGadget] }),
        '/garage?equipment=gadget-old',
      )

      expect(await screen.findByRole('heading', { level: 3, name: 'Alter Computer' })).toBeVisible()
      expect(highlighted(container)).toEqual(['gadget-old'])
    })

    it('ignores an unknown id', async () => {
      const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
      const { container } = renderPage(() => garage(), '/garage?equipment=unknown')

      await screen.findByRole('heading', { level: 3, name: 'Computer' })

      expect(highlighted(container)).toEqual([])
      expect(scroll).not.toHaveBeenCalled()
    })
  })

  it('shows independent empty states and keeps create actions available', async () => {
    const { user } = renderPage(() => garage({ bikes: [], gadgets: [] }))

    expect(await screen.findByText('Noch keine Fahrräder')).toBeVisible()
    expect(screen.getByText('Noch keine Gadgets')).toBeVisible()
    expect(screen.getByText('Keine Wartungsintervalle')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Fahrrad hinzufügen' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Gadget hinzufügen' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Hinzufügen' }))
    expect(
      await screen.findByRole('menuitem', { name: 'Wartungsintervall hinzufügen' }),
    ).toHaveAttribute('aria-disabled', 'true')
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

    await screen.findByRole('heading', { level: 2, name: 'Als Nächstes' })
    await chooseAdd(user, 'Wartungsintervall hinzufügen')
    const dialog = screen.getByRole('dialog', { name: 'Wartungsintervall hinzufügen' })
    await user.type(within(dialog).getByLabelText(/Name des Intervalls/), 'Service')
    await user.type(within(dialog).getByLabelText('Streckenintervall'), '500')
    expect(within(dialog).getByLabelText(/Fahrrad oder Gadget/)).toHaveDisplayValue('Bitte wählen')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(within(dialog).getByText('Wähle ein Fahrrad oder Gadget aus.')).toBeVisible()

    await user.selectOptions(within(dialog).getByLabelText(/Fahrrad oder Gadget/), 'bike:bike-1')

    expect(within(dialog).queryByText('Wähle ein Fahrrad oder Gadget aus.')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(calls('useGarageMutationsCreateCycleMutation')).toHaveLength(1)
    expect(calls('useGarageMutationsCreateCycleMutation')[0]).toMatchObject({
      maintenanceCycle: { bikeId: 'bike-1', gadgetId: null },
    })
  })

  it('does not request absent photos and retries a failed upload without recreating the bicycle', async () => {
    let saved = false
    vi.mocked(putBikePhoto)
      .mockRejectedValueOnce(new Error('upload failed'))
      .mockResolvedValueOnce()
    const { user, calls } = renderPage((operation) => {
      if (operation === 'GaragePageQuery') {
        return garage({ bikes: saved ? [{ ...bicycle, hasPhoto: true }] : [], gadgets: [] })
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
    expect(getBikePhoto).not.toHaveBeenCalled()
    await chooseAdd(user, 'Fahrrad hinzufügen')
    const dialog = screen.getByRole('dialog', { name: 'Fahrrad hinzufügen' })
    await user.type(within(dialog).getByLabelText('Marke'), 'Canyon')
    await user.type(within(dialog).getByLabelText('Modell'), 'Endurace')
    await user.upload(
      within(dialog).getByLabelText('Foto auswählen'),
      new File(['image'], 'bike.png', { type: 'image/png' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(await screen.findByText(/Fahrrad wurde gespeichert, aber das Foto/)).toBeVisible()
    expect(calls('useGarageMutationsCreateBikeMutation')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))

    expect(putBikePhoto).toHaveBeenCalledTimes(2)
    expect(calls('useGarageMutationsCreateBikeMutation')).toHaveLength(1)
  })

  it('translates all three section headings', async () => {
    await act(() => i18n.changeLanguage('en'))
    renderPage()

    expect(await screen.findByRole('heading', { level: 2, name: 'Bikes' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Gadgets' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Up next' })).toBeVisible()
  })
})

const confirm = (page: Page) =>
  page.user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Löschen' }))

describe('equipment display and delete', () => {
  it('folds price and description away until asked', async () => {
    const page = renderWith({}, { bikes: [detailed], gadgets: [] })
    const toggle = await screen.findByRole('button', { name: 'Details' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await page.user.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/2['’]400\.00/)).toBeVisible()
    expect(screen.getByText('Winterlaufräder')).toBeVisible()
  })

  it('offers no details without any', async () => {
    renderWith()
    await screen.findByRole('heading', { level: 3, name: 'Computer' })

    expect(screen.queryByRole('button', { name: 'Details' })).not.toBeInTheDocument()
  })

  it('shows source, tags and deactivation of a gadget', async () => {
    const page = renderWith(
      {},
      {
        bikes: [],
        gadgets: [
          { ...gadget, deactivationDate: '2020-03-01', tags: [{ id: 'tag-3', name: 'Licht' }] },
        ],
      },
    )

    await page.user.click(await screen.findByRole('button', { name: 'Ausser Betrieb (1)' }))

    const tile = (await screen.findByRole('heading', { level: 3, name: 'Computer' })).closest('li')!

    expect(within(tile).getByText('Manuell')).toBeVisible()
    expect(within(tile).getByText('Licht')).toBeVisible()
    expect(within(tile).getByText('Deaktiviert am 01.03.2020')).toBeVisible()
  })

  it('names the consequences, deletes and focuses the add button', async () => {
    const page = renderWith({ [DELETE_BICYCLE]: () => ({ data: { deleteBike: bicycle.id } }) })
    await chooseAction(page.user, 'Gravi', 'Löschen')
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Aktivitäten und Gadgets bleiben, verlieren aber die Zuordnung.',
    )

    await confirm(page)

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(page.calls(DELETE_BICYCLE)).toEqual([{ id: bicycle.id }])
    await waitFor(() => expect(screen.getByRole('button', { name: 'Hinzufügen' })).toHaveFocus())
  })

  it('deletes nothing when cancelled', async () => {
    const page = renderWith()
    await chooseAction(page.user, 'Computer', 'Löschen')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('mit seinen Wartungsintervallen')

    await page.user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Abbrechen' }),
    )

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(page.calls('useGarageMutationsDeleteGadgetMutation')).toHaveLength(0)
  })

  it('keeps the dialog when the delete fails', async () => {
    const page = renderWith({
      [DELETE_BICYCLE]: () => ({
        data: { deleteBike: null },
        errors: [{ message: 'server text' }],
      }),
    })
    await chooseAction(page.user, 'Gravi', 'Löschen')

    await confirm(page)

    expect(await screen.findByText('Eintrag konnte nicht gelöscht werden.')).toBeVisible()
    expect(screen.getByRole('alertdialog')).toBeVisible()
  })

  it('closes and reloads when the record is already gone', async () => {
    const page = renderWith({ [DELETE_BICYCLE]: () => ({ data: { deleteBike: null } }) })
    await chooseAction(page.user, 'Gravi', 'Löschen')

    await confirm(page)

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
  })
})

describe('maintenance cycles', () => {
  it('prefills an edit and sends the changed cycle', async () => {
    const page = renderWith({
      [UPDATE_CYCLE]: () => ({ data: { updateMaintenanceCycle: { id: 'cycle-1' } } }),
    })
    await screen.findByRole('heading', { level: 2, name: 'Als Nächstes' })
    await chooseAction(page.user, 'Kette reinigen · Gravi', 'Bearbeiten')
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
    await screen.findByRole('heading', { level: 2, name: 'Als Nächstes' })

    await chooseAction(page.user, 'Kette reinigen · Gravi', 'Löschen')
    expect(page.calls(DELETE_CYCLE)).toHaveLength(0)
    await confirm(page)

    expect(page.calls(DELETE_CYCLE)).toEqual([{ id: 'cycle-1' }])
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
  })
})

describe('maintenance cycle form errors', () => {
  const openNewCycle = async (page: Page) => {
    await screen.findByRole('heading', { level: 2, name: 'Als Nächstes' })
    await chooseAdd(page.user, 'Wartungsintervall hinzufügen')
    return within(screen.getByRole('dialog', { name: 'Wartungsintervall hinzufügen' }))
  }

  const fillCycle = async (page: Page, equipment = 'bike:bike-1') => {
    const dialog = await openNewCycle(page)
    await page.user.type(dialog.getByLabelText(/Name des Intervalls/), 'Service')
    await page.user.selectOptions(dialog.getByLabelText(/Fahrrad oder Gadget/), equipment)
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
    const dialog = await fillCycle(page, 'gadget:gadget-1')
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
  const withPhoto = { ...bicycle, hasPhoto: true }

  it('shows the stored photo', async () => {
    vi.mocked(getBikePhoto).mockResolvedValue(new Blob(['image']))
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:photo')
    renderWith({}, { bikes: [withPhoto] })

    const photo = await screen.findByRole('img', { name: 'Foto von Gravi' })

    await waitFor(() => expect(photo.querySelector('img')).toHaveAttribute('src', 'blob:photo'))
    createObjectUrl.mockRestore()
  })

  it('removes the photo after the bicycle was saved', async () => {
    vi.mocked(getBikePhoto).mockResolvedValue(null)
    const page = renderWith(
      {
        useGarageMutationsUpdateBikeMutation: () => ({
          data: { updateBike: { id: bicycle.id, uid: bicycle.uid } },
        }),
      },
      { bikes: [withPhoto] },
    )
    await chooseAction(page.user, 'Gravi', 'Bearbeiten')
    const dialog = screen.getByRole('dialog')

    await page.user.click(within(dialog).getByRole('button', { name: 'Foto entfernen' }))
    expect(within(dialog).getByText('Das Foto wird nach dem Speichern entfernt.')).toBeVisible()
    expect(deleteBikePhoto).not.toHaveBeenCalled()
    await page.user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(deleteBikePhoto).toHaveBeenCalledWith(bicycle.uid))
    expect(putBikePhoto).not.toHaveBeenCalled()
  })
})

const LOG_SERVICE = 'Service erfassen: Kette reinigen · Gravi'

describe('logging a service', () => {
  it('saves today and keeps the rest of the interval', async () => {
    const page = renderWith({
      [UPDATE_CYCLE]: () => ({ data: { updateMaintenanceCycle: { id: 'cycle-1' } } }),
    })

    await page.user.click(await screen.findByRole('button', { name: LOG_SERVICE }))
    await page.user.click(screen.getByRole('button', { name: 'Speichern' }))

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
  })

  it('keeps the row form and says so when the server rejects the service', async () => {
    const page = renderWith({
      [UPDATE_CYCLE]: () => ({ data: null, errors: [{ message: 'rejected' }] }),
    })

    await page.user.click(await screen.findByRole('button', { name: LOG_SERVICE }))
    await page.user.click(screen.getByRole('button', { name: 'Speichern' }))

    expect(await screen.findByText('Änderung konnte nicht gespeichert werden.')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Datum des Service' })).toBeVisible()
  })

  it('does not save a date in the future', async () => {
    const page = renderWith()

    await page.user.click(await screen.findByRole('button', { name: LOG_SERVICE }))
    const field = screen.getByRole('textbox', { name: 'Datum des Service' })
    await page.user.clear(field)
    await page.user.type(field, '01.01.2999')
    await page.user.click(screen.getByRole('button', { name: 'Speichern' }))

    expect(screen.getByText('Das Datum darf nicht in der Zukunft liegen.')).toBeVisible()
    expect(page.calls(UPDATE_CYCLE)).toHaveLength(0)
  })
})

describe('folded content', () => {
  it('hides intervals that need nothing and retired equipment until asked', async () => {
    const serviced = { ...bicycle.maintenanceCycles[0], status: 'OK' }
    const retired = {
      ...bicycle,
      id: 'bike-2',
      nickname: 'Oldie',
      deactivationDate: '2020-01-01',
      maintenanceCycles: [],
    }
    const page = renderWith(
      {},
      { bikes: [{ ...bicycle, maintenanceCycles: [serviced] }, retired], gadgets: [] },
    )

    expect(await screen.findByText('Zurzeit ist nichts fällig.')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Kette reinigen' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Oldie' })).not.toBeInTheDocument()

    await page.user.click(screen.getByRole('button', { name: '1 weiteres Intervall' }))
    await page.user.click(screen.getByRole('button', { name: 'Ausser Betrieb (1)' }))

    expect(await screen.findByRole('heading', { name: 'Kette reinigen' })).toBeVisible()
    expect(await screen.findByRole('heading', { name: 'Oldie' })).toBeVisible()
  })
})
