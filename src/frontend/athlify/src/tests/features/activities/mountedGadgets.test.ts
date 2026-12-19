import { describe, expect, it } from 'vitest'
import {
  gadgetIdsAfterBikeChange,
  type MountableGadget,
} from '../../../features/activities/mountedGadgets'

const today = new Date(2026, 11, 17)
const activityDate = new Date(2026, 5, 10, 8, 0)

const computer: MountableGadget = { id: 'computer', bikes: [{ id: 'road' }, { id: 'gravel' }] }
const chain: MountableGadget = { id: 'chain', bikes: [{ id: 'road' }] }
const wheels: MountableGadget = { id: 'wheels', bikes: [{ id: 'gravel' }] }
const gadgets = [computer, chain, wheels]

const change = (overrides: Partial<Parameters<typeof gadgetIdsAfterBikeChange>[0]>) =>
  gadgetIdsAfterBikeChange({
    previousBikeId: '',
    nextBikeId: 'road',
    gadgetIds: [],
    gadgets,
    activityDate,
    today,
    ...overrides,
  })

describe('gadgetIdsAfterBikeChange', () => {
  it('adds the gadgets mounted on the chosen bike', () => {
    expect(change({})).toEqual(['computer', 'chain'])
  })

  it('does not add gadgets that are out of service or bought after the activity date', () => {
    const outOfService = { ...chain, deactivationDate: '2026-12-17' }
    const later = { id: 'later', bikes: [{ id: 'road' }], purchaseDate: '2026-06-11' }
    const sameDay = { id: 'sameDay', bikes: [{ id: 'road' }], purchaseDate: '2026-06-10' }

    expect(change({ gadgets: [computer, outOfService, later, sameDay] })).toEqual([
      'computer',
      'sameDay',
    ])
  })

  it('removes the old bike gadgets, keeps the others and keeps a gadget mounted on both bikes', () => {
    expect(
      change({
        previousBikeId: 'road',
        nextBikeId: 'gravel',
        gadgetIds: ['computer', 'chain', 'light'],
      }),
    ).toEqual(['computer', 'light', 'wheels'])
  })

  it('removes the old bike gadgets when the bike is removed', () => {
    expect(
      change({ previousBikeId: 'road', nextBikeId: '', gadgetIds: ['computer', 'chain', 'light'] }),
    ).toEqual(['light'])
  })

  it('does not add a gadget twice', () => {
    expect(change({ gadgetIds: ['chain'] })).toEqual(['chain', 'computer'])
  })
})
