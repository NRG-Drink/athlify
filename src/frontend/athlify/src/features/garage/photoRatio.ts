import type { EquipmentKind } from './garageTypes'

/** The width to height ratios a photo is shown in: wide for a bicycle, compact for a gadget and in pickers. */
export const PHOTO_RATIOS = { wide: 16 / 9, compact: 4 / 3 } as const

export const photoRatioOf = (kind: EquipmentKind) =>
  kind === 'bike' ? PHOTO_RATIOS.wide : PHOTO_RATIOS.compact

/** The wide ratio shows the whole photo; the compact one fills its frame and crops the rest. */
export const photoFitOf = (ratio: number) => (ratio === PHOTO_RATIOS.wide ? 'contain' : 'cover')
