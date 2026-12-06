import type { TFunction } from 'i18next'

export function brandAndModel(item: { brand: string; model: string }) {
  return `${item.brand} ${item.model}`
}

export function isDeactivated(item: { deactivationDate?: string | null }, todayKey: string) {
  return item.deactivationDate != null && item.deactivationDate <= todayKey
}

export function equipmentLabel(item: { brand: string; model: string; nickname?: string | null }) {
  return item.nickname ?? brandAndModel(item)
}

export function equipmentOptionLabel(
  item: {
    brand: string
    model: string
    nickname?: string | null
    deactivationDate?: string | null
  },
  todayKey: string,
  t: TFunction,
) {
  const name = equipmentLabel(item)
  return isDeactivated(item, todayKey) ? t('garage.form.deactivatedOption', { name }) : name
}
