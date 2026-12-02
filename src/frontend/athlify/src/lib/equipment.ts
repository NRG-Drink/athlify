export function brandAndModel(item: { brand: string; model: string }) {
  return `${item.brand} ${item.model}`
}

export function vehicleLabel(item: { brand: string; model: string; nickname?: string | null }) {
  return item.nickname ?? brandAndModel(item)
}
