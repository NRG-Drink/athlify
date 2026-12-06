import type { garageEquipmentFields_item$data } from './__generated__/garageEquipmentFields_item.graphql'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

/** A bicycle as the Garage page query loads it. */
export type Vehicle = NonNullable<NonNullable<GaragePageQuery$data['vehicles']['nodes']>[number]> &
  garageEquipmentFields_item$data

/** A gadget as the Garage page query loads it. */
export type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]> &
  garageEquipmentFields_item$data

/** A bicycle or a gadget: what the Garage handles alike. */
export type EquipmentItem = Vehicle | Gadget

/** The kind of equipment, which decides the mutations and the fields only that kind has. */
export type EquipmentKind = 'vehicle' | 'gadget'

/** A maintenance cycle of a bicycle or gadget. */
export type MaintenanceCycle = NonNullable<Vehicle['maintenanceCycles'][number]>

/** Only gadgets select the bicycles they are mounted on. */
export const isGadget = (item: EquipmentItem): item is Gadget => 'vehicles' in item

export const kindOf = (item: EquipmentItem): EquipmentKind =>
  isGadget(item) ? 'gadget' : 'vehicle'
