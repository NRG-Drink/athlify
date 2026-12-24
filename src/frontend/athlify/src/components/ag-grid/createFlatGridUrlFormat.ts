import { DEFAULT_FROM } from '../../lib/period'
import type { createGridStateCodec } from './gridStateCodec'
import type { GridUrlFormat } from './gridUrlFormat'

type GridStateUrlCodec = Pick<
  ReturnType<typeof createGridStateCodec>,
  'parseFilterModel' | 'parseSortModel' | 'applyGridState'
>

export function createFlatGridUrlFormat(
  codec: GridStateUrlCodec,
  names: { quick: string; from: string; to: string },
): GridUrlFormat {
  return {
    read: (params) => ({
      filters: {
        quick: params.get(names.quick) ?? '',
        from: params.get(names.from) ?? DEFAULT_FROM,
        to: params.get(names.to) ?? '',
        grid: codec.parseFilterModel(params),
      },
      sort: codec.parseSortModel(params),
    }),
    write: (params, change) => {
      const next = new URLSearchParams(params)
      for (const key of ['quick', 'to'] as const) {
        const value = change[key]
        if (value) next.set(names[key], value)
        else if (value === '') next.delete(names[key])
      }
      if (change.from === DEFAULT_FROM) next.delete(names.from)
      else if (change.from !== undefined) next.set(names.from, change.from)
      if (change.grid === undefined && change.sort === undefined) return next
      return codec.applyGridState(
        next,
        change.grid ?? codec.parseFilterModel(params),
        change.sort ?? codec.parseSortModel(params),
      )
    },
  }
}
