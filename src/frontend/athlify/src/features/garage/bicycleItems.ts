import { localeFor } from '../../i18n/useFormat'
import { brandAndModel, vehicleLabel } from '../../lib/equipment'
import type { BicycleList_vehicles$data } from './__generated__/BicycleList_vehicles.graphql'

export interface BicycleItem {
  id: string
  name: string
  /** Set only when a nickname is the name. */
  brandAndModel: string | null
  tags: readonly { id: string; name: string }[]
  source: string
  purchaseDate: string | null
  /** The deactivation date once it is reached; null while the bicycle is in use. */
  deactivatedOn: string | null
  totalDistance: number
}

export function bicycleItems(
  vehicles: BicycleList_vehicles$data,
  today: string,
  language: string,
): BicycleItem[] {
  const collator = new Intl.Collator(localeFor(language))
  const retiredLast = (item: BicycleItem) => Number(item.deactivatedOn !== null)

  return vehicles
    .map((vehicle): BicycleItem => {
      const { deactivationDate } = vehicle
      return {
        id: vehicle.id,
        name: vehicleLabel(vehicle),
        brandAndModel: vehicle.nickname ? brandAndModel(vehicle) : null,
        tags: vehicle.tags,
        source: vehicle.source,
        purchaseDate: vehicle.purchaseDate ?? null,
        deactivatedOn: deactivationDate && deactivationDate <= today ? deactivationDate : null,
        totalDistance: vehicle.totalDistance,
      }
    })
    .sort((a, b) => retiredLast(a) - retiredLast(b) || collator.compare(a.name, b.name))
}
