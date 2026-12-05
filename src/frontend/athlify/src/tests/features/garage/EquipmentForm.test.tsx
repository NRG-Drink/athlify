import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { renderWithRelay, type Handler } from '../../utils/relay'
import { chooseAction, chooseAdd } from './garageActions'
import { bicycle, gadget, garage } from './garageFixtures'

vi.mock('../../../features/garage/vehiclePhotoApi', () => ({
  getVehiclePhoto: vi.fn().mockResolvedValue(null),
  putVehiclePhoto: vi.fn(),
  deleteVehiclePhoto: vi.fn(),
}))

const CREATE_BICYCLE = 'useGarageMutationsCreateVehicleMutation'
const UPDATE_BICYCLE = 'useGarageMutationsUpdateVehicleMutation'
const CREATE_GADGET = 'useGarageMutationsCreateGadgetMutation'
const UPDATE_GADGET = 'useGarageMutationsUpdateGadgetMutation'
const CREATE_TAG = 'useCreateTagMutation'

const detailed = { ...bicycle, price: 2400, description: 'Winterlaufräder' }

function renderPage(
  mutations: Record<string, () => unknown> = {},
  data: Parameters<typeof garage>[0] = {},
) {
  const handler: Handler = (operation) =>
    operation === 'GaragePageQuery' ? garage(data) : (mutations[operation]?.() ?? { data: null })
  return renderWithRelay(<GaragePage />, handler, { path: '/garage', routePath: '/garage' })
}

type Page = ReturnType<typeof renderPage>

const created = () => ({ data: { createVehicle: { id: 'vehicle-new', uid: 'uid-new' } } })

async function open(page: Page, command: string) {
  const edited = /^«(.+)» bearbeiten$/.exec(command)?.[1]
  if (edited) await chooseAction(page.user, edited, 'Bearbeiten')
  else await chooseAdd(page.user, command)
  return screen.getByRole('dialog')
}

async function fillRequired(page: Page, dialog: HTMLElement) {
  await page.user.type(within(dialog).getByLabelText('Marke'), 'Canyon')
  await page.user.type(within(dialog).getByLabelText('Modell'), 'Endurace')
}

const save = (page: Page, dialog: HTMLElement) =>
  page.user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

const moreDetails = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: 'Weitere Details' })

const textbox = (dialog: HTMLElement, name: string) => within(dialog).getByRole('textbox', { name })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('equipment form', () => {
  it.each([
    [
      'Gadget hinzufügen',
      'Fahrten montierter Velos zählen ab diesem Tag.',
      'Fahrten montierter Velos zählen bis und mit diesem Tag.',
    ],
    ['Velo hinzufügen', '', ''],
  ])('describes the dates after «%s»', async (command, purchase, deactivation) => {
    const page = renderPage()
    const dialog = await open(page, command)

    await page.user.click(moreDetails(dialog))

    expect(textbox(dialog, 'Kaufdatum')).toHaveAccessibleDescription(purchase)
    expect(textbox(dialog, 'Ausser Betrieb ab')).toHaveAccessibleDescription(deactivation)
  })

  it('creates a bicycle with all fields and tags', async () => {
    const page = renderPage({ [CREATE_BICYCLE]: created })
    const dialog = await open(page, 'Velo hinzufügen')
    expect(moreDetails(dialog)).toHaveAttribute('aria-expanded', 'false')
    await fillRequired(page, dialog)
    await page.user.type(within(dialog).getByLabelText('Name'), 'Renner')
    await page.user.click(within(dialog).getByRole('checkbox', { name: 'Gravel' }))
    await page.user.click(moreDetails(dialog))
    await page.user.type(textbox(dialog, 'Kaufdatum'), '1.2.2026')
    await page.user.type(textbox(dialog, 'Preis'), '12,50')
    await page.user.type(textbox(dialog, 'Beschreibung'), 'Schnell')

    await save(page, dialog)

    expect(page.calls(CREATE_BICYCLE)).toEqual([
      {
        vehicle: {
          brand: 'Canyon',
          model: 'Endurace',
          nickname: 'Renner',
          purchaseDate: '2026-02-01',
          deactivationDate: null,
          price: 12.5,
          description: 'Schnell',
          tagIds: ['tag-1'],
        },
      },
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
  }, 30_000)

  it('prefills an edit with the fold open and sends the complete input', async () => {
    const page = renderPage(
      {
        [UPDATE_BICYCLE]: () => ({ data: { updateVehicle: { id: bicycle.id, uid: bicycle.uid } } }),
      },
      { vehicles: [detailed] },
    )
    const dialog = await open(page, '«Gravi» bearbeiten')

    expect(moreDetails(dialog)).toHaveAttribute('aria-expanded', 'true')
    expect(textbox(dialog, 'Kaufdatum')).toHaveValue('12.09.2026')
    expect(textbox(dialog, 'Preis')).toHaveValue('2400')
    await save(page, dialog)

    expect(page.calls(UPDATE_BICYCLE)[0]).toMatchObject({
      id: bicycle.id,
      vehicle: {
        nickname: 'Gravi',
        purchaseDate: '2026-09-12',
        price: 2400,
        description: 'Winterlaufräder',
        tagIds: ['tag-1'],
      },
    })
  })

  it('shows client errors under the fields, focuses the first and saves nothing', async () => {
    const page = renderPage()
    const dialog = await open(page, 'Velo hinzufügen')

    await save(page, dialog)

    expect(within(dialog).getAllByText('Pflichtfeld.')).toHaveLength(2)
    expect(within(dialog).getByLabelText(/Marke/)).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(within(dialog).getByLabelText(/Marke/)).toHaveFocus())
    expect(page.calls(CREATE_BICYCLE)).toHaveLength(0)
  })

  it('keeps the focus in the field being corrected', async () => {
    const page = renderPage()
    const dialog = await open(page, 'Velo hinzufügen')
    await save(page, dialog)
    const brand = within(dialog).getByLabelText(/Marke/)
    await waitFor(() => expect(brand).toHaveFocus())

    await page.user.type(brand, 'Canyon')

    expect(brand).toHaveValue('Canyon')
    expect(brand).toHaveFocus()
  })

  it('opens the fold for an error inside it and focuses the field', async () => {
    const page = renderPage()
    const dialog = await open(page, 'Velo hinzufügen')
    await fillRequired(page, dialog)
    await page.user.click(moreDetails(dialog))
    await page.user.type(textbox(dialog, 'Preis'), 'abc')
    await page.user.click(moreDetails(dialog))
    await waitFor(() => expect(moreDetails(dialog)).toHaveAttribute('aria-expanded', 'false'))

    await save(page, dialog)

    expect(moreDetails(dialog)).toHaveAttribute('aria-expanded', 'true')
    expect(within(dialog).getByText('Bitte eine Zahl eingeben.')).toBeVisible()
    await waitFor(() => expect(textbox(dialog, 'Preis')).toHaveFocus())
    expect(page.calls(CREATE_BICYCLE)).toHaveLength(0)
  })

  const serverError = (field: string | undefined, rule?: string) => ({
    message: 'server text',
    extensions: { code: 'VALIDATION_ERROR', field, rule, maxLength: 100 },
  })

  it('translates server errors of a failed create and keeps the input', async () => {
    const page = renderPage({
      [CREATE_BICYCLE]: () => ({ data: null, errors: [serverError('brand', 'TOO_LONG')] }),
    })
    const dialog = await open(page, 'Velo hinzufügen')
    await fillRequired(page, dialog)

    await save(page, dialog)

    expect(await within(dialog).findByText('Höchstens 100 Zeichen.')).toBeVisible()
    expect(within(dialog).getByLabelText(/Marke/)).toHaveValue('Canyon')
    expect(screen.queryByText('server text')).not.toBeInTheDocument()
  })

  it('translates server errors of a failed update, also inside the fold', async () => {
    const page = renderPage({
      [UPDATE_BICYCLE]: () => ({
        data: { updateVehicle: null },
        errors: [serverError('price', 'PRICE_TOO_LARGE')],
      }),
    })
    const dialog = await open(page, '«Gravi» bearbeiten')

    await save(page, dialog)

    expect(await within(dialog).findByText('Der Preis ist zu gross.')).toBeVisible()
  })

  it('shows a general message for an error without a field', async () => {
    const page = renderPage({
      [CREATE_BICYCLE]: () => ({ data: null, errors: [serverError(undefined)] }),
    })
    const dialog = await open(page, 'Velo hinzufügen')
    await fillRequired(page, dialog)

    await save(page, dialog)

    expect(await screen.findByText('Änderung konnte nicht gespeichert werden.')).toBeVisible()
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('discards the input on cancel', async () => {
    const page = renderPage()
    let dialog = await open(page, 'Velo hinzufügen')
    await fillRequired(page, dialog)

    await page.user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    dialog = await open(page, 'Velo hinzufügen')

    expect(within(dialog).getByLabelText(/Marke/)).toHaveValue('')
    expect(page.calls(CREATE_BICYCLE)).toHaveLength(0)
  })

  it('creates a tag with Enter, ticks it and does not submit the form', async () => {
    const page = renderPage({
      [CREATE_TAG]: () => ({ data: { createTag: { id: 'tag-2', name: 'Winter' } } }),
    })
    const dialog = await open(page, 'Velo hinzufügen')

    await page.user.type(within(dialog).getByLabelText('Neuer Tag'), 'Winter{Enter}')

    expect(await within(dialog).findByRole('checkbox', { name: 'Winter' })).toBeChecked()
    expect(within(dialog).getByLabelText('Neuer Tag')).toHaveValue('')
    expect(page.calls(CREATE_TAG)).toEqual([{ input: { name: 'Winter' } }])
    expect(page.calls(CREATE_BICYCLE)).toHaveLength(0)
    expect(within(dialog).queryByText('Pflichtfeld.')).not.toBeInTheDocument()
  })

  it('ticks an existing tag instead of creating it twice', async () => {
    const page = renderPage()
    const dialog = await open(page, 'Velo hinzufügen')

    await page.user.type(within(dialog).getByLabelText('Neuer Tag'), 'gravel')
    await page.user.click(within(dialog).getByRole('button', { name: 'Erstellen' }))

    expect(within(dialog).getByRole('checkbox', { name: 'Gravel' })).toBeChecked()
    expect(page.calls(CREATE_TAG)).toHaveLength(0)
  })

  it('keeps the typed name when the tag cannot be created', async () => {
    const page = renderPage({
      [CREATE_TAG]: () => ({ data: null, errors: [serverError(undefined)] }),
    })
    const dialog = await open(page, 'Velo hinzufügen')

    await page.user.type(within(dialog).getByLabelText('Neuer Tag'), 'Winter{Enter}')

    expect(await screen.findByText(/Der Tag konnte nicht erstellt werden/)).toBeVisible()
    expect(within(dialog).getByLabelText('Neuer Tag')).toHaveValue('Winter')
  })

  it.each([
    [[], []],
    [['Gravi'], ['vehicle-1']],
    [
      ['Gravi', 'Alt (ausser Betrieb)'],
      ['vehicle-1', 'vehicle-2'],
    ],
  ])('creates a gadget linked to %o', async (names, vehicleIds) => {
    const retired = { ...bicycle, id: 'vehicle-2', nickname: 'Alt', deactivationDate: '2020-01-01' }
    const page = renderPage(
      { [CREATE_GADGET]: () => ({ data: { createGadget: { id: 'gadget-new' } } }) },
      { vehicles: [bicycle, retired], gadgets: [] },
    )
    const dialog = await open(page, 'Gadget hinzufügen')
    await fillRequired(page, dialog)
    for (const name of names) {
      await page.user.click(within(dialog).getByRole('checkbox', { name }))
    }

    await save(page, dialog)

    expect(page.calls(CREATE_GADGET)[0]).toMatchObject({ gadget: { vehicleIds } })
  })

  it('unlinks every bicycle of a gadget', async () => {
    const page = renderPage({
      [UPDATE_GADGET]: () => ({ data: { updateGadget: { id: gadget.id } } }),
    })
    const dialog = await open(page, '«Computer» bearbeiten')

    await page.user.click(within(dialog).getByRole('checkbox', { name: 'Gravi' }))
    await save(page, dialog)

    expect(page.calls(UPDATE_GADGET)[0]).toMatchObject({ gadget: { vehicleIds: [] } })
  })

  it('says when there is no bicycle to link', async () => {
    const page = renderPage({}, { vehicles: [], gadgets: [] })
    const dialog = await open(page, 'Gadget hinzufügen')

    expect(within(dialog).getByText('Noch keine Velos zum Zuordnen.')).toBeVisible()
  })
})
