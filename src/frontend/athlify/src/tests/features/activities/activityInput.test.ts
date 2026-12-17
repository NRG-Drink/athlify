import i18next from 'i18next'
import { describe, expect, it } from 'vitest'
import {
  activityToValues,
  newActivityValues,
  parseDuration,
  toInput,
  validate,
  type ActivityInputValues,
} from '../../../features/activities/activityInput'
import { formatDuration } from '../../../features/activities/activityFormatting'
import { formatDateTime } from '../../../lib/dates'

const t = i18next.getFixedT('de')
const now = new Date(2026, 9, 12, 7, 30)

const valid = (overrides: Partial<ActivityInputValues> = {}): ActivityInputValues => ({
  ...newActivityValues({}, now),
  duration: '1:30',
  distance: '42,5',
  ...overrides,
})

describe('parseDuration', () => {
  it('reads h:mm', () => {
    expect(parseDuration('1:30')).toBe(5400)
    expect(parseDuration(' 12:05 ')).toBe(43500)
    expect(parseDuration('0:00')).toBe(0)
  })

  it('reads hours, minutes and seconds', () => {
    expect(parseDuration('1:05:09')).toBe(3909)
    expect(parseDuration('0:00:45')).toBe(45)
    expect(parseDuration('1:30')).toBe(5400)
    expect(parseDuration('596523:14:07')).toBe(2_147_483_647)
  })

  it('reads whole hours', () => {
    expect(parseDuration('3')).toBe(10800)
    expect(parseDuration(' 90 ')).toBe(324000)
    expect(parseDuration('0')).toBe(0)
  })

  it('reads decimal hours with a point or a comma, rounded to the second', () => {
    expect(parseDuration('1.50')).toBe(5400)
    expect(parseDuration('1,5')).toBe(5400)
    expect(parseDuration('0.25')).toBe(900)
    expect(parseDuration('1.333')).toBe(4799)
    expect(parseDuration('1.30')).toBe(4680)
  })

  it('rejects anything else', () => {
    expect(parseDuration('')).toBeNull()
    expect(parseDuration('-3')).toBeNull()
    expect(parseDuration('1:75')).toBeNull()
    expect(parseDuration('1:02:60')).toBeNull()
    expect(parseDuration('1:02:5')).toBeNull()
    expect(parseDuration('1:02:05:00')).toBeNull()
    expect(parseDuration('1:5')).toBeNull()
    expect(parseDuration('abc')).toBeNull()
    expect(parseDuration('1.')).toBeNull()
    expect(parseDuration('.5')).toBeNull()
    expect(parseDuration('1,5,0')).toBeNull()
  })

  it('reads any number of hour digits, which validation then limits', () => {
    expect(parseDuration('600000:00')).toBe(2_160_000_000)
    expect(parseDuration(`${'9'.repeat(400)}:00`)).toBe(Infinity)
    expect(parseDuration(`${'9'.repeat(400)}.5`)).toBe(Infinity)
  })
})

describe('elapsed time', () => {
  it('is optional and sent as null when empty', () => {
    expect(toInput(valid()).elapsedTime).toBeNull()
    expect(toInput(valid({ elapsedDuration: '2:00' })).elapsedTime).toBe(7200)
  })

  it('keeps the seconds', () => {
    expect(toInput(valid({ elapsedDuration: '2:00:59' })).elapsedTime).toBe(7259)
  })

  it('may equal the duration to the second but not be a second shorter', () => {
    const equal = valid({ duration: '1:02:05', elapsedDuration: '1:02:05' })
    expect(validate(equal, t, now)).toEqual({})
    expect(toInput(equal)).toMatchObject({ time: 3725, elapsedTime: 3725 })

    const shorter = valid({ duration: '1:02:05', elapsedDuration: '1:02:04' })
    expect(validate(shorter, t, now).elapsedDuration).toBeDefined()
  })

  it('must not be shorter than the duration and must be a duration', () => {
    expect(validate(valid({ elapsedDuration: '1:29' }), t, now).elapsedDuration).toBe(
      'Die Gesamtzeit darf nicht kürzer als die Dauer sein.',
    )
    expect(validate(valid({ elapsedDuration: 'abc' }), t, now).elapsedDuration).toBe(
      'Bitte im Format Std:Min:Sek, Std:Min oder in Stunden (z. B. 1,5) eingeben.',
    )
  })
})

describe('validate', () => {
  it('accepts a minimal ride', () => {
    expect(validate(valid(), t, now)).toEqual({})
  })

  it('requires date, duration and distance', () => {
    expect(validate(valid({ date: '', duration: '', distance: ' ' }), t, now)).toEqual({
      date: 'Pflichtfeld.',
      duration: 'Pflichtfeld.',
      distance: 'Pflichtfeld.',
    })
  })

  it('rejects a date more than a day ahead', () => {
    const tomorrow = formatDateTime(new Date(now.getTime() + 23 * 3600 * 1000))
    const later = formatDateTime(new Date(now.getTime() + 25 * 3600 * 1000))
    expect(validate(valid({ date: tomorrow }), t, now).date).toBeUndefined()
    expect(validate(valid({ date: later }), t, now).date).toBe(
      'Das Datum darf nicht in der Zukunft liegen.',
    )
  })

  it('checks duration format and that it is above zero', () => {
    expect(validate(valid({ duration: '3' }), t, now).duration).toBeUndefined()
    expect(validate(valid({ duration: '1h' }), t, now).duration).toBe(
      'Bitte im Format Std:Min:Sek, Std:Min oder in Stunden (z. B. 1,5) eingeben.',
    )
    expect(validate(valid({ duration: '0:00' }), t, now).duration).toBe(
      'Bitte einen Wert grösser als 0 eingeben.',
    )
  })

  it('rejects durations beyond the 32-bit seconds the API stores, including overflow', () => {
    expect(validate(valid({ duration: '596523:14' }), t, now).duration).toBeUndefined()
    for (const duration of ['596523:15', '600000:00', '600000.5', '600000', `${'9'.repeat(400)}`])
      expect(validate(valid({ duration }), t, now).duration).toBe('Höchstens 596523:14:07.')
  })

  it('allows zero but not negative distance and elevation', () => {
    expect(validate(valid({ distance: '0', elevationGain: '0' }), t, now)).toEqual({})
    expect(validate(valid({ distance: '-1', elevationGain: '-5' }), t, now)).toEqual({
      distance: 'Bitte einen Wert ab 0 eingeben.',
      elevationGain: 'Bitte einen Wert ab 0 eingeben.',
    })
    expect(validate(valid({ distance: 'x' }), t, now).distance).toBe('Bitte eine Zahl eingeben.')
  })

  it('checks heart rates: whole numbers from 20 to 250', () => {
    expect(
      validate(
        valid({ heartRateMin: '19', heartRateAverage: '142,5', heartRateMax: '251' }),
        t,
        now,
      ),
    ).toEqual({
      heartRateMin: 'Bitte einen Wert zwischen 20 und 250 eingeben.',
      heartRateAverage: 'Bitte eine ganze Zahl eingeben.',
      heartRateMax: 'Bitte einen Wert zwischen 20 und 250 eingeben.',
    })
  })

  it('keeps min ≤ average ≤ max', () => {
    const order = 'Min ≤ Ø ≤ Max – bitte prüfe die Werte.'
    expect(validate(valid({ heartRateMin: '170', heartRateMax: '120' }), t, now)).toEqual({
      heartRateMax: order,
    })
    expect(
      validate(
        valid({ heartRateMin: '120', heartRateAverage: '110', heartRateMax: '170' }),
        t,
        now,
      ),
    ).toEqual({ heartRateAverage: order })
    expect(validate(valid({ heartRateAverage: '180', heartRateMax: '170' }), t, now)).toEqual({
      heartRateAverage: order,
    })
    expect(
      validate(
        valid({ heartRateMin: '120', heartRateAverage: '142', heartRateMax: '170' }),
        t,
        now,
      ),
    ).toEqual({})
  })

  it.each([
    ['mood', 'Stimmung: Bitte einen Wert zwischen 1 und 5 wählen.'],
    ['wind', 'Wind: Bitte einen Wert zwischen 1 und 5 wählen.'],
  ] as const)('checks the %s against its scale and names it', (key, message) => {
    expect(validate(valid({ [key]: 6 }), t, now)[key]).toBe(message)
    expect(validate(valid({ [key]: 5 }), t, now)[key]).toBeUndefined()
  })

  it('checks effort from 1 to 10', () => {
    const message = 'Anstrengung: Bitte einen Wert zwischen 1 und 10 wählen.'
    expect(validate(valid({ effort: 0 }), t, now).effort).toBe(message)
    expect(validate(valid({ effort: 11 }), t, now).effort).toBe(message)
    expect(validate(valid({ effort: 2.5 }), t, now).effort).toBe(message)
    expect(validate(valid({ effort: 7 }), t, now).effort).toBeUndefined()
  })

  it('limits the name', () => {
    expect(validate(valid({ name: 'x'.repeat(151) }), t, now).name).toBe('Höchstens 150 Zeichen.')
    expect(validate(valid({ name: 'x'.repeat(150) }), t, now).name).toBeUndefined()
  })

  it('limits the description', () => {
    expect(validate(valid({ description: 'x'.repeat(2001) }), t, now).description).toBe(
      'Höchstens 2000 Zeichen.',
    )
  })
})

describe('toInput', () => {
  it('maps text to the mutation input with null for empty optional fields', () => {
    expect(toInput(valid({ name: '  ', description: '  ', bikeId: '' }))).toEqual({
      date: now.toISOString(),
      typeId: null,
      time: 5400,
      elapsedTime: null,
      distance: 42.5,
      elevationGain: null,
      tss: null,
      name: null,
      description: null,
      heartRateMin: null,
      heartRateMax: null,
      heartRateAverage: null,
      mood: null,
      effort: null,
      wind: null,
      bikeId: null,
      gadgetIds: [],
      tagIds: [],
    })
  })

  it('passes filled values through, trimmed and parsed', () => {
    const input = toInput(
      valid({
        elevationGain: '2340',
        name: ' Gotthard ',
        description: ' Gotthard-Runde ',
        heartRateMin: '120',
        heartRateAverage: '142',
        heartRateMax: '170',
        effort: 7,
        mood: 4,
        wind: 2,
        bikeId: 'bike-1',
        gadgetIds: ['gadget-1'],
        tagIds: ['tag-1', 'tag-2'],
      }),
    )
    expect(input).toMatchObject({
      elevationGain: 2340,
      name: 'Gotthard',
      description: 'Gotthard-Runde',
      heartRateMin: 120,
      heartRateAverage: 142,
      heartRateMax: 170,
      effort: 7,
      mood: 4,
      wind: 2,
      bikeId: 'bike-1',
      gadgetIds: ['gadget-1'],
      tagIds: ['tag-1', 'tag-2'],
    })
  })

  it('keeps the seconds of an imported ride that the form shows', () => {
    expect(formatDuration(3725)).toBe('1:02:05')
    expect(toInput(valid({ duration: formatDuration(3725) })).time).toBe(3725)
    expect(toInput(valid({ duration: '1:03:05' })).time).toBe(3785)
    expect(toInput(valid({ duration: '1:02' })).time).toBe(3720)
  })
})

describe('input values', () => {
  const activity = {
    date: new Date(2026, 9, 1, 18, 15).toISOString(),
    type: { id: 'type-gravel' },
    time: 3725,
    elapsedTime: null,
    distance: 98,
    elevationGain: null,
    tss: 85.4,
    description: 'Gotthard-Runde',
    heartRateMin: null,
    heartRateMax: null,
    heartRateAverage: 142,
    mood: null,
    effort: null,
    wind: 1,
    bike: { id: 'bike-1' },
    gadgets: [{ id: 'gadget-1' }],
    tags: [],
  }

  it('starts empty, with type and bicycle of the latest activity', () => {
    expect(newActivityValues({}, now)).toMatchObject({
      date: '12.10.2026, 07:30',
      typeId: '',
      bikeId: '',
    })
    expect(newActivityValues({ typeId: 'type-indoor', bikeId: 'bike-2' }, now)).toMatchObject({
      typeId: 'type-indoor',
      bikeId: 'bike-2',
    })
  })

  it('reads an activity', () => {
    const values = activityToValues(activity)
    expect(values).toMatchObject({
      date: '01.10.2026, 18:15',
      typeId: 'type-gravel',
      duration: '1:02:05',
      distance: '98',
      elevationGain: '',
      tss: '85.4',
      bikeId: 'bike-1',
      heartRateAverage: '142',
      wind: 1,
      mood: null,
      gadgetIds: ['gadget-1'],
    })
  })
})
