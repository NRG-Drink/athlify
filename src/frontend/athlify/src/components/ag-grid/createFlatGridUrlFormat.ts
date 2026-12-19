import type { createGridStateCodec } from './gridStateCodec'
import type { GridUrlFormat } from './gridUrlFormat'

type GridStateUrlCodec = Pick<
  ReturnType<typeof createGridStateCodec>,
  'parseFilterModel' | 'parseSortModel' | 'applyGridState'
>

/** One parameter each for the quick filter and the range, the grid filters flattened beside them. */
export function createFlatGridUrlFormat(
  codec: GridStateUrlCodec,
  names: { quick: string; from: string; to: string },
): GridUrlFormat {
  return {
    read: (params) => ({
      filters: {
        quick: params.get(names.quick) ?? '',
        from: params.get(names.from) ?? '',
        to: params.get(names.to) ?? '',
        grid: codec.parseFilterModel(params),
      },
      sort: codec.parseSortModel(params),
    }),
    write: (params, change) => {
      const next = new URLSearchParams(params)
      for (const key of ['quick', 'from', 'to'] as const) {
        const value = change[key]
        if (value) next.set(names[key], value)
        else if (value === '') next.delete(names[key])
      }
      if (change.grid === undefined && change.sort === undefined) return next
      return codec.applyGridState(
        next,
        change.grid ?? codec.parseFilterModel(params),
        change.sort ?? codec.parseSortModel(params),
      )
    },
  }
}
