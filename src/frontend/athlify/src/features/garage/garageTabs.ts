export const garageTabs = ['bicycles', 'gadgets'] as const

type GarageTab = (typeof garageTabs)[number]

export function parseGarageTab(raw: string | null): GarageTab {
  return garageTabs.find((tab) => tab === raw) ?? 'bicycles'
}
