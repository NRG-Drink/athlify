import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GaragePage } from '../../../features/garage/GaragePage'
import { renderWithRelay, type Handler } from '../../utils/relay'
import { chooseAdd, openEquipment, toggleInPicker } from './garageActions'
import { bicycle, gadget, garage, withMaintenance } from './garageFixtures'

vi.mock('../../../features/garage/equipmentPhotoApi', () => ({
  getEquipmentPhoto: vi.fn().mockResolvedValue(null),
  putEquipmentPhoto: vi.fn(),
  deleteEquipmentPhoto: vi.fn(),
}))

const CREATE_BICYCLE = 'useGarageMutationsCreateBikeMutation'
const UPDATE_BICYCLE = 'useGarageMutationsUpdateBikeMutation'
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
  return renderWithRelay(<GaragePage />, withMaintenance(handler), {
    path: '/garage',
    routePath: '/garage',
  })
}

type Page = ReturnType<typeof renderPage>

const created = () => ({ data: { createBike: { id: 'bike-new', uid: 'uid-new' } } })

async function open(page: Page, command: string) {
  const edited = /^«(.+)» bearbeiten$/.exec(command)?.[1]
  if (edited) await openEquipment(page.user, edited)
  else await chooseAdd(page.user, command)
  return screen.getByRole('dialog')
}

async function fillRequired(page: Page, dialog: HTMLElement) {
  await page.user.type(within(dialog).getByLabelText('Marke'), 'Canyon')
  await page.user.type(within(dialog).getByLabelText('Modell'), 'Endurace')
}

const save = (page: Page, dialog: HTMLElement) =>
  page.user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

async function openTags(page: Page, dialog: HTMLElement) {
  await page.user.click(within(dialog).getByRole('button', { name: /^Tags/ }))
  return within(dialog).findByRole('combobox', { name: 'Tags' })
}

const textbox = (dialog: HTMLElement, name: string) => within(dialog).getByRole('textbox', { name })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('equipment form', () => {
  it.each([
    [
      'Gadget hinzufügen',
      'Montierte Zubehörteile werden erst bei Aktivitäten ab diesem Tag vorgeschlagen.',
      'Nach diesem Tag werden montierte Zubehörteile nicht mehr vorgeschlagen.',
    ],
    ['Fahrrad hinzufügen', '', ''],
  ])('describes the dates after «%s»', async (command, purchase, deactivation) => {
    const page = renderPage()
    const dialog = await open(page, command)

    expect(textbox(dialog, 'Kaufdatum')).toHaveAccessibleDescription(purchase)
    expect(textbox(dialog, 'Ausser Betrieb ab')).toHaveAccessibleDescription(deactivation)
  })

  it('creates a bicycle with all fields and tags', async () => {
    const page = renderPage({ [CREATE_BICYCLE]: created })
    const dialog = await open(page, 'Fahrrad hinzufügen')
    await fillRequired(page, dialog)
    await page.user.type(within(dialog).getByLabelText('Name'), 'Renner')
    await toggleInPicker(page.user, within(dialog), 'Tags', ['Gravel'])
    await page.user.type(textbox(dialog, 'Kaufdatum'), '1.2.2026')
    await page.user.type(textbox(dialog, 'Preis'), '12,50')
    await page.user.type(textbox(dialog, 'Beschreibung'), 'Schnell')

    await save(page, dialog)

    expect(page.calls(CREATE_BICYCLE)).toEqual([
      {
        bike: {
          brand: 'Canyon',
          model: 'Endurace',
          nickname: 'Renner',
          purchaseDate: '2026-02-01',
          deactivationDate: null,
          price: 12.5,
          description: 'Schnell',
          gadgetIds: [],
          tagIds: ['tag-1'],
        },
      },
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(page.calls('GaragePageQuery')).toHaveLength(2))
  }, 30_000)

  it('prefills an edit and sends the complete input', async () => {
    const page = renderPage(
      {
        [UPDATE_BICYCLE]: () => ({ data: { updateBike: { id: bicycle.id, uid: bicycle.uid } } }),
      },
      { bikes: [detailed] },
    )
    const dialog = await open(page, '«Gravi» bearbeiten')

    expect(textbox(dialog, 'Kaufdatum')).toHaveValue('12.09.2026')
    expect(textbox(dialog, 'Preis')).toHaveValue('2400')
    await save(page, dialog)

    expect(page.calls(UPDATE_BICYCLE)[0]).toMatchObject({
      id: bicycle.id,
      bike: {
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
    const dialog = await open(page, 'Fahrrad hinzufügen')

    await save(page, dialog)

    expect(within(dialog).getAllByText('Pflichtfeld.')).toHaveLength(2)
    expect(within(dialog).getByLabelText(/Marke/)).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(within(dialog).getByLabelText(/Marke/)).toHaveFocus())
    expect(page.calls(CREATE_BICYCLE)).toHaveLength(0)
  })

  it('keeps the focus in the field being corrected', async () => {
    const page = renderPage()
    const dialog = await open(page, 'Fahrrad hinzufügen')
    await save(page, dialog)
    const brand = within(dialog).getByLabelText(/Marke/)
    await waitFor(() => expect(brand).toHaveFocus())

    await page.user.type(brand, 'Canyon')

    expect(brand).toHaveValue('Canyon')
    expect(brand).toHaveFocus()
  })

  it('focuses an invalid field further down the form', async () => {
    const page = renderPage()
    const dialog = await open(page, 'Fahrrad hinzufügen')
    await fillRequired(page, dialog)
    await page.user.type(textbox(dialog, 'Preis'), 'abc')

    await save(page, dialog)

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
    const dialog = await open(page, 'Fahrrad hinzufügen')
    await fillRequired(page, dialog)

    await save(page, dialog)

    expect(await within(dialog).findByText('Höchstens 100 Zeichen.')).toBeVisible()
    expect(within(dialog).getByLabelText(/Marke/)).toHaveValue('Canyon')
    expect(screen.queryByText('server text')).not.toBeInTheDocument()
  })

  it('translates server errors of a failed update', async () => {
    const page = renderPage({
      [UPDATE_BICYCLE]: () => ({
        data: { updateBike: null },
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
    const dialog = await open(page, 'Fahrrad hinzufügen')
    await fillRequired(page, dialog)

    await save(page, dialog)

    expect(await screen.findByText('Änderung konnte nicht gespeichert werden.')).toBeVisible()
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('discards the input on cancel', async () => {
    const page = renderPage()
    let dialog = await open(page, 'Fahrrad hinzufügen')
    await fillRequired(page, dialog)

    await page.user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    dialog = await open(page, 'Fahrrad hinzufügen')

    expect(within(dialog).getByLabelText(/Marke/)).toHaveValue('')
    expect(page.calls(CREATE_BICYCLE)).toHaveLength(0)
  })

  it('creates a tag with Enter, picks it and does not submit the form', async () => {
    const page = renderPage({
      [CREATE_TAG]: () => ({ data: { createTag: { id: 'tag-2', name: 'Winter' } } }),
    })
    const dialog = await open(page, 'Fahrrad hinzufügen')

    await page.user.type(await openTags(page, dialog), 'Winter{Enter}')

    expect(await within(dialog).findByRole('option', { name: 'Winter' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(page.calls(CREATE_TAG)).toEqual([{ input: { name: 'Winter' } }])
    expect(page.calls(CREATE_BICYCLE)).toHaveLength(0)
    expect(within(dialog).queryByText('Pflichtfeld.')).not.toBeInTheDocument()
  })

  it('offers no new tag for an existing name', async () => {
    const page = renderPage()
    const dialog = await open(page, 'Fahrrad hinzufügen')

    await page.user.type(await openTags(page, dialog), 'gravel')

    expect(within(dialog).getByRole('option', { name: 'Gravel' })).toBeVisible()
    expect(within(dialog).queryByRole('option', { name: /erstellen/ })).not.toBeInTheDocument()
  })

  it('keeps the typed name when the tag cannot be created', async () => {
    const page = renderPage({
      [CREATE_TAG]: () => ({ data: null, errors: [serverError(undefined)] }),
    })
    const dialog = await open(page, 'Fahrrad hinzufügen')
    const search = await openTags(page, dialog)

    await page.user.type(search, 'Winter{Enter}')

    expect(await screen.findByText(/Der Tag konnte nicht erstellt werden/)).toBeVisible()
    expect(search).toHaveValue('Winter')
  })

  it.each([
    [[], []],
    [['Gravi'], ['bike-1']],
    [
      ['Gravi', 'Alt (ausser Betrieb)'],
      ['bike-1', 'bike-2'],
    ],
  ])('creates a gadget linked to %o', async (names, bikeIds) => {
    const retired = { ...bicycle, id: 'bike-2', nickname: 'Alt', deactivationDate: '2020-01-01' }
    const page = renderPage(
      { [CREATE_GADGET]: () => ({ data: { createGadget: { id: 'gadget-new' } } }) },
      { bikes: [bicycle, retired], gadgets: [] },
    )
    const dialog = await open(page, 'Gadget hinzufügen')
    await fillRequired(page, dialog)
    if (names.length > 0) {
      await toggleInPicker(page.user, within(dialog), 'Montiert an', names)
    }

    await save(page, dialog)

    expect(page.calls(CREATE_GADGET)[0]).toMatchObject({ gadget: { bikeIds } })
  })

  it('mounts gadgets on a new bicycle', async () => {
    const page = renderPage({ [CREATE_BICYCLE]: created })
    const dialog = await open(page, 'Fahrrad hinzufügen')
    await fillRequired(page, dialog)
    await toggleInPicker(page.user, within(dialog), 'Gadgets', ['Computer'])

    await save(page, dialog)

    expect(page.calls(CREATE_BICYCLE)[0]).toMatchObject({ bike: { gadgetIds: ['gadget-1'] } })
  })

  it('unmounts the gadgets of a bicycle', async () => {
    const page = renderPage({
      [UPDATE_BICYCLE]: () => ({ data: { updateBike: { id: bicycle.id, uid: bicycle.uid } } }),
    })
    const dialog = await open(page, '«Gravi» bearbeiten')

    await toggleInPicker(page.user, within(dialog), 'Gadgets', ['Computer'])
    await save(page, dialog)

    expect(page.calls(UPDATE_BICYCLE)[0]).toMatchObject({ bike: { gadgetIds: [] } })
  })

  it('unlinks every bicycle of a gadget', async () => {
    const page = renderPage({
      [UPDATE_GADGET]: () => ({ data: { updateGadget: { id: gadget.id } } }),
    })
    const dialog = await open(page, '«Computer» bearbeiten')

    await toggleInPicker(page.user, within(dialog), 'Montiert an', ['Gravi'])
    await save(page, dialog)

    expect(page.calls(UPDATE_GADGET)[0]).toMatchObject({ gadget: { bikeIds: [] } })
  })

  it('says when there is no bicycle to link', async () => {
    const page = renderPage({}, { bikes: [], gadgets: [] })
    const dialog = await open(page, 'Gadget hinzufügen')

    expect(within(dialog).getByText('Noch keine Fahrräder zum Zuordnen.')).toBeVisible()
  })
})
