import type { garageEquipmentFields_item$data } from './__generated__/garageEquipmentFields_item.graphql'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

/** A bicycle as the Garage page query loads it. */
export type Bike = NonNullable<NonNullable<GaragePageQuery$data['bikes']['nodes']>[number]> &
  garageEquipmentFields_item$data

/** A gadget as the Garage page query loads it. */
export type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]> &
  garageEquipmentFields_item$data

/** A bicycle or a gadget: what the Garage handles alike. */
export type EquipmentItem = Bike | Gadget

/** The kind of equipment, which decides the mutations and the fields only that kind has. */
export type EquipmentKind = 'bike' | 'gadget'

/** A maintenance cycle of a bicycle or gadget. */
export type MaintenanceCycle = NonNullable<Bike['maintenanceCycles'][number]>

/** Only gadgets select the bicycles they are mounted on. */
export const isGadget = (item: EquipmentItem): item is Gadget => 'bikes' in item

export const kindOf = (item: EquipmentItem): EquipmentKind => (isGadget(item) ? 'gadget' : 'bike')

/** Largest page the API answers; a reload never asks for more. */
export const MAX_PAGE_SIZE = 200

/** Which maintenance intervals the list asks the server for. */
export type MaintenanceFilter = {
  /** Null asks for every interval in service. */
  status: readonly ('DUE' | 'DUE_SOON' | 'UNKNOWN' | 'OK' | 'INACTIVE')[] | null
  bike: string | null
  gadget: string | null
  includeRelated: boolean
}
