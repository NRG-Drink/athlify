import type { TFunction } from 'i18next'

export function equipmentAge(purchaseDate: string, todayKey: string) {
  const [year, month, day] = purchaseDate.split('-').map(Number)
  const [toYear, toMonth, toDay] = todayKey.split('-').map(Number)
  const total = Math.max(0, (toYear - year) * 12 + toMonth - month - (toDay < day ? 1 : 0))
  return { years: Math.floor(total / 12), months: total % 12 }
}

export function ageText(purchaseDate: string, todayKey: string, t: TFunction) {
  const { years, months } = equipmentAge(purchaseDate, todayKey)
  const monthText = t('garage.showroom.age.months', { count: months })
  if (years === 0) return monthText
  const yearText = t('garage.showroom.age.years', { count: years })
  return months === 0 ? yearText : `${yearText} ${monthText}`
}
