import { describe, expect, it } from 'vitest'
import type { PageViewData } from '../../components/saved-views/pageView'
import { pageViewMatches } from '../../components/saved-views/pageViewMatches'

type Filters = { quick: string; grid: Record<string, unknown> }

const shown: PageViewData<Filters, { charts: string[] }> = {
  filters: { quick: 'a', grid: { name: { type: 'contains', filter: 'x' } } },
  sort: [{ colId: 'date', sort: 'desc' }],
  columns: [
    { colId: 'date', width: 100, hide: false, pinned: null },
    { colId: 'name', width: 200, hide: false, pinned: null },
  ],
  extra: { charts: ['weight'] },
  fullWidth: false,
}

const [date, name] = shown.columns!

describe('pageViewMatches', () => {
  it.each([
    ['filter', { filters: { ...shown.filters, quick: 'b' } }],
    ['sort', { sort: [{ colId: 'date', sort: 'asc' as const }] }],
    ['column order', { columns: [name!, date!] }],
    ['column width', { columns: [{ ...date!, width: 101 }, name!] }],
    ['hidden column', { columns: [{ ...date!, hide: true }, name!] }],
    ['pinned column', { columns: [{ ...date!, pinned: 'left' as const }, name!] }],
    ['extra', { extra: { charts: ['boneMass'] } }],
    ['full width', { fullWidth: true }],
  ])('counts a changed %s', (_part, change) => {
    expect(pageViewMatches({ ...shown, ...change }, shown)).toBe(false)
  })

  it('ignores the parts a view does not store', () => {
    expect(pageViewMatches({ filters: shown.filters }, shown)).toBe(true)
  })

  it('ignores columns and extra the page does not know yet', () => {
    expect(pageViewMatches(shown, { ...shown, columns: [], extra: undefined })).toBe(true)
  })

  it('ignores columns that were added after the view was saved', () => {
    const later = { colId: 'mood', width: 90 }

    expect(pageViewMatches(shown, { ...shown, columns: [date!, later, name!] })).toBe(true)
  })

  it('ignores the width of a column that stretches with the screen', () => {
    const stretched = { columns: [date!, { ...name!, width: 900, flex: 1 }] }

    expect(pageViewMatches(shown, { ...shown, ...stretched })).toBe(true)
  })

  it('counts the width of a stretched column once the view holds one set by hand', () => {
    const saved = { columns: [date!, { ...name!, flex: null }] }
    const stretched = { columns: [date!, { ...name!, width: 900, flex: 1 }] }

    expect(pageViewMatches({ ...shown, ...saved }, { ...shown, ...stretched })).toBe(false)
  })

  it('treats a missing hide and pin like false and none', () => {
    const bare = shown.columns!.map(({ colId, width }) => ({ colId, width }))

    expect(pageViewMatches({ ...shown, columns: bare }, shown)).toBe(true)
  })

  it('does not depend on the order of filter keys', () => {
    const reordered = { grid: { name: { filter: 'x', type: 'contains' } }, quick: 'a' }

    expect(pageViewMatches({ ...shown, filters: reordered }, shown)).toBe(true)
  })

  it('compares the filters as the page normalizes them', () => {
    const spaced = { ...shown.filters, quick: 'a ' }

    expect(
      pageViewMatches({ ...shown, filters: spaced }, shown, {
        normalizeFilters: (filters) => ({ ...filters, quick: filters.quick.trim() }),
      }),
    ).toBe(true)
  })
})
