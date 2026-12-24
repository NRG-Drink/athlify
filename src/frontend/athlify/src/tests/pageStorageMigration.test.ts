import { describe, expect, it, vi } from 'vitest'
import { migratePageStorage } from '../pageStorageMigration'

const oldKey = 'athlify.bodystats.columns.v1'
const newKey = 'athlify.bodyStats.columns.v1'

describe('migratePageStorage', () => {
  it('moves a remembered value to the new key, once', () => {
    localStorage.setItem(oldKey, 'columns')

    migratePageStorage()
    migratePageStorage()

    expect(localStorage.getItem(newKey)).toBe('columns')
    expect(localStorage.getItem(oldKey)).toBeNull()
  })

  it('keeps a value that already exists under the new key', () => {
    localStorage.setItem(oldKey, 'old')
    localStorage.setItem(newKey, 'new')

    migratePageStorage()

    expect(localStorage.getItem(newKey)).toBe('new')
  })

  it('moves the Dashboard charts and table width out of the preferences, once', () => {
    const preferencesKey = 'athlify.dashboard.preferences.v1'
    const extraKey = 'athlify.dashboard.extra.v1'
    localStorage.setItem(
      preferencesKey,
      JSON.stringify({
        controlsOpen: true,
        cardsOpen: { table: false, chart: false },
        chartMetrics: ['body.weight'],
        tableWidth: 55,
      }),
    )

    migratePageStorage()
    migratePageStorage()

    expect(JSON.parse(localStorage.getItem(extraKey) ?? '')).toMatchObject({
      charts: [{ open: false, metrics: ['body.weight'] }],
      tableWidth: 55,
    })
    expect(JSON.parse(localStorage.getItem(preferencesKey) ?? '')).toEqual({
      cardsOpen: { table: false },
    })
  })

  it('moves the Body-Stats chart settings into their own key and keeps the old metric', () => {
    localStorage.setItem(
      'athlify.bodystats.preferences.v1',
      JSON.stringify({
        chartOpen: false,
        metric: 'boneMass',
        chartKinds: { 'body.weight': 'bar' },
        chartGrouping: 'week',
      }),
    )

    migratePageStorage()
    migratePageStorage()

    expect(JSON.parse(localStorage.getItem('athlify.bodyStats.extra.v1') ?? '')).toEqual({
      chartKinds: { 'body.weight': 'bar' },
      chartGrouping: 'week',
    })
    expect(JSON.parse(localStorage.getItem('athlify.bodyStats.preferences.v1') ?? '')).toEqual({
      chartOpen: false,
      metric: 'boneMass',
    })
  })

  describe('default time range', () => {
    const viewKey = 'athlify.events.view.v1'
    const searchKey = 'athlify.events.search.v1'

    it.each([
      [null, 'from='],
      ['q=Lauf', 'q=Lauf&from='],
      ['from=2026-01-01', 'from=2026-01-01'],
    ])('keeps what a chosen view showed for the remembered filters %s', (search, expected) => {
      localStorage.clear()
      localStorage.setItem(viewKey, 'view-1')
      if (search) localStorage.setItem(searchKey, search)

      migratePageStorage()

      expect(localStorage.getItem(searchKey)).toBe(expected)
    })

    it('starts everyone else on the default range, also a view chosen later', () => {
      localStorage.clear()
      localStorage.setItem(searchKey, 'q=Lauf')

      migratePageStorage()
      localStorage.setItem(viewKey, 'view-1')
      migratePageStorage()

      expect(localStorage.getItem(searchKey)).toBe('q=Lauf')
    })
  })

  it('does not stop the app when the storage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const report = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => migratePageStorage()).not.toThrow()
    expect(report).toHaveBeenCalled()
  })
})
