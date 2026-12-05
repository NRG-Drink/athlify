export function brandAndModel(item: { brand: string; model: string }) {
  return `${item.brand} ${item.model}`
}

export function isDeactivated(item: { deactivationDate?: string | null }, todayKey: string) {
  return item.deactivationDate != null && item.deactivationDate <= todayKey
}

export function vehicleLabel(item: { brand: string; model: string; nickname?: string | null }) {
  return item.nickname ?? brandAndModel(item)
}
