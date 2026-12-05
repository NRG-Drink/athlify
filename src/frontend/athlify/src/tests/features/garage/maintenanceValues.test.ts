import i18n from 'i18next'
import { describe, expect, it } from 'vitest'
import {
  mapMaintenanceErrors,
  serviceInput,
  toMaintenanceInput,
  toMaintenanceValues,
  validateMaintenance,
  type MaintenanceFormValues,
} from '../../../features/garage/maintenanceValues'
import type { MaintenanceCycle } from '../../../features/garage/garageTypes'
import { bicycle } from './garageFixtures'

const cycle = bicycle.maintenanceCycles[0] as MaintenanceCycle

const valid: MaintenanceFormValues = {
  name: 'Service',
  equipment: 'vehicle:vehicle-1',
  intervalDistance: '500',
  intervalDays: '',
  lastServiceDate: '',
  description: '',
}

const errorsOf = (change: Partial<MaintenanceFormValues>) =>
  validateMaintenance({ ...valid, ...change }, i18n.t)

describe('validateMaintenance', () => {
  it('accepts one or both intervals', () => {
    expect(errorsOf({})).toEqual({})
    expect(errorsOf({ intervalDistance: '', intervalDays: '90' })).toEqual({})
    expect(errorsOf({ intervalDistance: '1,5', intervalDays: '90' })).toEqual({})
  })

  it('requires a name, equipment and an interval', () => {
    expect(errorsOf({ name: '  ', equipment: '', intervalDistance: '' })).toEqual({
      name: 'Gib einen Namen für das Intervall ein.',
      equipment: 'Wähle ein Velo oder Gadget aus.',
      intervalDistance: 'Gib ein Intervall in Kilometern oder Tagen ein.',
    })
  })

  it.each([
    ['intervalDistance', '0', 'Das Intervall muss grösser als 0 sein.'],
    ['intervalDistance', '-1', 'Das Intervall muss grösser als 0 sein.'],
    ['intervalDistance', 'abc', 'Bitte eine Zahl eingeben.'],
    ['intervalDays', '0', 'Das Intervall muss grösser als 0 sein.'],
    ['intervalDays', '1,5', 'Bitte eine ganze Zahl eingeben.'],
    ['intervalDays', '3000000000', 'Bitte eine ganze Zahl eingeben.'],
    ['lastServiceDate', '31.02.2026', 'Gib ein Datum als TT.MM.JJJJ ein.'],
    ['lastServiceDate', '01.01.2999', 'Das Datum darf nicht in der Zukunft liegen.'],
  ] as const)('rejects %s "%s"', (field, value, message) => {
    expect(errorsOf({ [field]: value })[field]).toBe(message)
  })

  it('rejects a too long name and description', () => {
    expect(errorsOf({ name: 'a'.repeat(101), description: 'a'.repeat(2001) })).toEqual({
      name: 'Höchstens 100 Zeichen.',
      description: 'Höchstens 2000 Zeichen.',
    })
  })
})

describe('conversion', () => {
  it('turns the form text into the API input', () => {
    expect(
      toMaintenanceInput({
        ...valid,
        name: ' Service ',
        equipment: 'gadget:gadget-1',
        intervalDistance: '1,5',
        lastServiceDate: '1.2.25',
        description: ' ',
      }),
    ).toEqual({
      vehicleId: null,
      gadgetId: 'gadget-1',
      name: 'Service',
      intervalDistance: 1.5,
      intervalDays: null,
      lastServiceDate: '2025-02-01',
      description: null,
    })
  })

  it('shows a stored cycle as it is typed and sends it back unchanged', () => {
    const values = toMaintenanceValues(cycle)

    expect(values.equipment).toBe('vehicle:vehicle-1')
    expect(values.lastServiceDate).toBe('01.01.2026')
    expect(toMaintenanceInput(values)).toEqual(serviceInput(cycle, '2026-01-01'))
  })
})

describe('mapMaintenanceErrors', () => {
  const rejection = (field: string, rule?: string) => ({
    message: 'rejected',
    extensions: { code: 'VALIDATION_ERROR', field, rule },
  })

  it.each([
    ['name', undefined, 'name', 'form.errors.required'],
    ['name', 'TOO_LONG', 'name', 'garage.validation.tooLong'],
    ['description', 'TOO_LONG', 'description', 'garage.validation.tooLong'],
    ['vehicleId', 'EXACTLY_ONE_PARENT', 'equipment', 'garage.validation.equipmentRequired'],
    [
      'intervalDistance',
      'INTERVAL_REQUIRED',
      'intervalDistance',
      'garage.validation.intervalRequired',
    ],
    [
      'intervalDays',
      'INTERVAL_NOT_POSITIVE',
      'intervalDays',
      'garage.validation.intervalNotPositive',
    ],
    [
      'lastServiceDate',
      'DATE_IN_FUTURE',
      'lastServiceDate',
      'garage.validation.serviceDateInFuture',
    ],
  ])('maps %s with rule %s', (field, rule, formField, key) => {
    expect(mapMaintenanceErrors([rejection(field, rule)])).toMatchObject({
      fieldErrors: { [formField]: key },
      general: false,
    })
  })

  it('reports an error without a field as general', () => {
    expect(mapMaintenanceErrors([{ message: 'Bicycle not found' }])).toMatchObject({
      fieldErrors: {},
      general: true,
    })
  })
})
