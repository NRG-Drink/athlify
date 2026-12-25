export function movedTo(ids: readonly string[], id: string, place: number) {
  const next = ids.filter((other) => other !== id)
  next.splice(place, 0, id)
  return next
}
