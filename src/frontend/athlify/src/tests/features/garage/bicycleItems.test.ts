import { describe, expect, it } from 'vitest'
import { bicycleItems } from '../../../features/garage/bicycleItems'
import type { BicycleList_vehicles$data } from '../../../features/garage/__generated__/BicycleList_vehicles.graphql'

type Vehicle = BicycleList_vehicles$data[number]

const TODAY = '2026-06-15'

const vehicle = (id: string, values: Partial<Vehicle> = {}) =>
  ({
    id,
    brand: 'Canyon',
    model: 'Grail',
    nickname: null,
    purchaseDate: null,
    deactivationDate: null,
    source: 'MANUAL',
    totalDistance: 0,
    tags: [],
    ...values,
  }) as unknown as Vehicle

const items = (...vehicles: Vehicle[]) => bicycleItems(vehicles, TODAY, 'de')

describe('bicycleItems', () => {
  it('names a bicycle by its nickname and keeps brand and model as a second line', () => {
    const [item] = items(vehicle('1', { nickname: 'Gravi' }))

    expect(item.name).toBe('Gravi')
    expect(item.brandAndModel).toBe('Canyon Grail')
  })

  it('has no second line when brand and model are the name', () => {
    const [item] = items(vehicle('1'))

    expect(item.name).toBe('Canyon Grail')
    expect(item.brandAndModel).toBeNull()
  })

  it.each([
    ['2026-06-14', '2026-06-14'],
    [TODAY, TODAY],
    ['2026-06-16', null],
    [null, null],
  ])('treats the deactivation date %s as deactivated on %s', (deactivationDate, expected) => {
    expect(items(vehicle('1', { deactivationDate }))[0].deactivatedOn).toBe(expected)
  })

  it('lists active bicycles first and deactivated ones last, each by the displayed name', () => {
    const sorted = items(
      vehicle('old', { nickname: 'Alt-Velo', deactivationDate: '2020-01-01' }),
      vehicle('speedy', { nickname: 'Speedy' }),
      vehicle('older', { nickname: 'Aelter', deactivationDate: '2019-01-01' }),
      vehicle('cube', { brand: 'Cube', model: 'Attain' }),
      vehicle('oeko', { nickname: 'Öko' }),
      vehicle('zebra', { nickname: 'zebra' }),
    )

    expect(sorted.map((item) => item.name)).toEqual([
      'Cube Attain',
      'Öko',
      'Speedy',
      'zebra',
      'Aelter',
      'Alt-Velo',
    ])
  })

  it('keeps the server order of bicycles with the same name', () => {
    const sorted = items(vehicle('second-brand'), vehicle('first-brand'))

    expect(sorted.map((item) => item.id)).toEqual(['second-brand', 'first-brand'])
  })
})
