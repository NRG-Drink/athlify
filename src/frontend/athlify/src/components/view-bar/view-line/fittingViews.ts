/**
 * The indexes of the views that fit into the line, in their order. The chosen view is always among
 * them, and at least one view is shown however narrow the line is.
 */
export function fittingViews(
  widths: readonly number[],
  available: number,
  chosen: number,
  gap = 0,
): ReadonlySet<number> {
  const shown = new Set<number>()
  let used = 0
  const take = (index: number) => {
    const next = used + (shown.size > 0 ? gap : 0) + widths[index]!
    if (shown.size > 0 && next > available) return false
    used = next
    shown.add(index)
    return true
  }
  if (chosen >= 0 && chosen < widths.length) take(chosen)
  for (let index = 0; index < widths.length; index++) {
    if (index !== chosen && !take(index)) break
  }
  return shown
}
