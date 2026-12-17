import type { TFunction } from 'i18next'
import i18n from 'i18next'
import { describe, expect, it } from 'vitest'
import {
  emptyEquipmentValues,
  mapEquipmentErrors,
  toEquipmentInput,
  toEquipmentValues,
  validateEquipment,
} from '../../../features/garage/equipmentValues'

const t = i18n.t.bind(i18n) as TFunction
const valid = { ...emptyEquipmentValues, brand: 'Canyon', model: 'Grail' }

describe('validateEquipment', () => {
  it('accepts brand and model alone', () => {
    expect(validateEquipment(valid, t)).toEqual({})
  })

  it.each([
    [{ brand: ' ' }, 'brand', 'Pflichtfeld.'],
    [{ model: '' }, 'model', 'Pflichtfeld.'],
    [{ nickname: 'x'.repeat(101) }, 'nickname', 'Höchstens 100 Zeichen.'],
    [{ description: 'x'.repeat(2001) }, 'description', 'Höchstens 2000 Zeichen.'],
    [{ price: 'abc' }, 'price', 'Bitte eine Zahl eingeben.'],
    [{ price: '-1' }, 'price', 'Der Preis darf nicht negativ sein.'],
    [{ price: '100000000' }, 'price', 'Der Preis ist zu gross.'],
    [{ purchaseDate: '31.02.2026' }, 'purchaseDate', 'Gib ein Datum als TT.MM.JJJJ ein.'],
    [
      { purchaseDate: '02.03.2026', deactivationDate: '01.03.2026' },
      'deactivationDate',
      'Das Datum darf nicht vor dem Kaufdatum liegen.',
    ],
  ])('rejects %o', (change, field, message) => {
    expect(validateEquipment({ ...valid, ...change }, t)).toEqual({ [field]: message })
  })
})

describe('toEquipmentInput', () => {
  it('trims text and sends null for blank optional values', () => {
    expect(toEquipmentInput({ ...valid, brand: ' Canyon ', nickname: '  ' })).toEqual({
      brand: 'Canyon',
      model: 'Grail',
      nickname: null,
      purchaseDate: null,
      deactivationDate: null,
      price: null,
      description: null,
      tagIds: [],
    })
  })

  it('reads a decimal comma and the app date format', () => {
    expect(toEquipmentInput({ ...valid, price: '12,50', purchaseDate: '1.2.2026' })).toMatchObject({
      price: 12.5,
      purchaseDate: '2026-02-01',
    })
  })

  it('round-trips a stored record', () => {
    const record = {
      brand: 'Canyon',
      model: 'Grail',
      nickname: 'Gravi',
      purchaseDate: '2026-09-12',
      deactivationDate: '2026-10-01',
      price: 0,
      description: 'Zeile 1\nZeile 2',
      tags: [{ id: 'tag-1' }],
    }

    const values = toEquipmentValues(record)

    expect(values).toMatchObject({ purchaseDate: '12.09.2026', price: '0' })
    expect(toEquipmentInput(values)).toEqual({
      ...record,
      tags: undefined,
      tagIds: ['tag-1'],
    })
  })
})

describe('mapEquipmentErrors', () => {
  const error = (field?: string, rule?: string, extra = {}) => ({
    message: 'server text',
    extensions: { code: 'VALIDATION_ERROR', field, rule, ...extra },
  })

  it('maps every server rule to a field message', () => {
    expect(
      mapEquipmentErrors([
        error('brand'),
        error('model', 'TOO_LONG', { maxLength: 100 }),
        error('price', 'PRICE_TOO_LARGE'),
        error('deactivationDate', 'DEACTIVATION_BEFORE_PURCHASE'),
      ]),
    ).toEqual({
      fieldErrors: {
        brand: 'form.errors.required',
        model: 'garage.validation.tooLong',
        price: 'garage.validation.priceTooLarge',
        deactivationDate: 'garage.validation.deactivationBeforePurchase',
      },
      fieldValues: { model: { max: 100 } },
      general: false,
    })
    expect(mapEquipmentErrors([error('price', 'PRICE_NEGATIVE')]).fieldErrors).toEqual({
      price: 'garage.validation.priceNegative',
    })
  })

  it('reports an error without a field as general', () => {
    expect(mapEquipmentErrors([error()]).general).toBe(true)
  })
})
