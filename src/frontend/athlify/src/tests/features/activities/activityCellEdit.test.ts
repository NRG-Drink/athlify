import i18next from 'i18next'
import { describe, expect, it } from 'vitest'
import { activityInputFromCellChange } from '../../../features/activities/activityCellEdit'
import type { ActivityInputSource } from '../../../features/activities/activityInput'

const t = i18next.getFixedT('de')

const row: ActivityInputSource = {
  date: '2025-05-15T07:30:00.000Z',
  type: { id: 'type-road' },
  time: 5400,
  elapsedTime: 9000,
  distance: 42.5,
  elevationGain: 300,
  tss: 80,
  description: 'Morning ride',
  heartRateMin: 110,
  heartRateAverage: 140,
  heartRateMax: 170,
  mood: 4,
  effort: 5,
  wind: 2,
  bike: { id: 'bike-1' },
  gadgets: [{ id: 'gadget-1' }],
  tags: [{ id: 'tag-1' }],
}

describe('activityInputFromCellChange', () => {
  it('keeps the elapsed time when another cell changes, and clears or sets it from its own', () => {
    expect(activityInputFromCellChange(row, 'distance', '50', t)).toMatchObject({
      input: { elapsedTime: 9000, tss: 80 },
    })
    expect(activityInputFromCellChange(row, 'elapsedTime', '2:45', t)).toMatchObject({
      input: { elapsedTime: 9900 },
    })
    expect(activityInputFromCellChange(row, 'elapsedTime', '', t)).toMatchObject({
      input: { elapsedTime: null },
    })
  })

  it('rejects a duration above the elapsed time', () => {
    expect(activityInputFromCellChange(row, 'time', '3:00', t)).toEqual({
      error: 'Die Gesamtzeit darf nicht kürzer als die Dauer sein.',
    })
  })

  it('converts edited date, duration and decimal cells into one valid input', () => {
    expect(activityInputFromCellChange(row, 'time', '1,25', t)).toMatchObject({
      input: { time: 4500 },
    })
    const result = activityInputFromCellChange(row, 'time', '2:05', t)

    expect(result).toMatchObject({
      input: {
        date: row.date,
        time: 7500,
        distance: 42.5,
        bikeId: 'bike-1',
        gadgetIds: ['gadget-1'],
        tagIds: ['tag-1'],
      },
    })

    const dated = activityInputFromCellChange(row, 'date', '16.05.2025, 08:15', t)
    expect(dated).toMatchObject({
      input: { date: new Date(2025, 4, 16, 8, 15).toISOString() },
    })
  })

  it('keeps relationship and heart-rate edits in the complete mutation input', () => {
    const result = activityInputFromCellChange(row, 'tags', ['tag-2'], t)

    expect(result).toMatchObject({
      input: {
        heartRateMin: 110,
        heartRateAverage: 140,
        heartRateMax: 170,
        gadgetIds: ['gadget-1'],
        tagIds: ['tag-2'],
      },
    })
  })

  it('rejects invalid cell values instead of building a mutation input', () => {
    expect(activityInputFromCellChange(row, 'heartRateMin', '180', t)).toEqual({
      error: t('activities.form.errors.heartRateOrder'),
    })
    expect(activityInputFromCellChange(row, 'distance', '-1', t)).toEqual({
      error: 'Bitte einen Wert ab 0 eingeben.',
    })
    for (const duration of ['600000:00', `${'9'.repeat(400)}:00`])
      expect(activityInputFromCellChange(row, 'time', duration, t)).toEqual({
        error: 'Höchstens 596523:14:07.',
      })
  })

  it.each([
    ['-1', 'Bitte einen Wert ab 0 eingeben.'],
    ['viel', 'Bitte eine Zahl eingeben.'],
    ['10001', 'Höchstens 10000 TSS.'],
  ])('rejects a TSS of %s', (value, error) => {
    expect(activityInputFromCellChange(row, 'tss', value, t)).toEqual({ error })
  })

  it('ignores columns which are not editable activity inputs', () => {
    expect(activityInputFromCellChange(row, 'averageSpeed', 25, t)).toBeNull()
  })

  it.each([
    ['type', 'type-gravel', { typeId: 'type-gravel' }],
    ['name', 'Gotthard', { name: 'Gotthard' }],
    ['description', 'Intervalle', { description: 'Intervalle' }],
    ['distance', '50,5', { distance: 50.5 }],
    ['elevationGain', '', { elevationGain: null }],
    ['tss', '120,5', { tss: 120.5 }],
    ['tss', '', { tss: null }],
    ['heartRateMin', '100', { heartRateMin: 100 }],
    ['heartRateMax', '180', { heartRateMax: 180 }],
    ['effort', '8', { effort: 8 }],
    ['mood', '5', { mood: 5 }],
    ['mood', '', { mood: null }],
    ['wind', '', { wind: null }],
    ['bike', '', { bikeId: null }],
    ['tags', [], { tagIds: [] }],
  ])('writes an edit of the %s column', (column, value, changed) => {
    expect(activityInputFromCellChange(row, column, value, t)).toMatchObject({ input: changed })
  })

  it.each(['mood', 'wind'])('rejects an unknown %s', (column) => {
    expect(activityInputFromCellChange(row, column, 'NOPE', t)).toEqual({
      error: expect.any(String),
    })
  })

  describe('choosing a bike', () => {
    const mountable = [
      { id: 'gadget-1', bikes: [{ id: 'bike-1' }] },
      { id: 'gadget-2', bikes: [{ id: 'bike-2' }] },
      { id: 'gadget-3', bikes: [{ id: 'bike-1' }, { id: 'bike-2' }] },
    ]
    const bikeRow = { ...row, gadgets: [{ id: 'gadget-1' }, { id: 'gadget-9' }] }

    it('swaps the gadgets mounted on the old bike for those mounted on the new one', () => {
      const result = activityInputFromCellChange(bikeRow, 'bike', 'bike-2', t, {
        previousValue: 'bike-1',
        mountable,
      })

      expect(result).toMatchObject({
        input: { bikeId: 'bike-2', gadgetIds: ['gadget-9', 'gadget-2', 'gadget-3'] },
      })
    })

    it('leaves the gadgets alone without the mounting data', () => {
      expect(activityInputFromCellChange(bikeRow, 'bike', 'bike-2', t)).toMatchObject({
        input: { bikeId: 'bike-2', gadgetIds: ['gadget-1', 'gadget-9'] },
      })
    })
  })
})
