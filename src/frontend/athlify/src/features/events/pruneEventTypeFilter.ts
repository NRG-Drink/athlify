import type { GridFilterModel } from '../../components/ag-grid/gridStateCodec'

/** Drops deleted types from the type filter; a filter that only held deleted ones is removed. */
export function pruneEventTypeFilter(
  model: GridFilterModel,
  known: ReadonlySet<string> | undefined,
): GridFilterModel {
  const { type, ...others } = model
  const values = (type as { values?: string[] } | undefined)?.values
  if (!known || !values) return model
  const remaining = values.filter((id) => known.has(id))
  if (remaining.length === values.length) return model
  return remaining.length === 0 ? others : { ...others, type: { values: remaining } }
}
