import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

/** A bicycle as the Garage page query loads it. */
export type Bike = NonNullable<NonNullable<GaragePageQuery$data['bikes']['nodes']>[number]>

/** A gadget as the Garage page query loads it. */
export type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]>

/** A maintenance cycle of a bicycle or gadget. */
export type MaintenanceCycle = NonNullable<Bike['maintenanceCycles'][number]>
