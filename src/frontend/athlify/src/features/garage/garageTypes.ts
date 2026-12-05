import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

/** A bicycle as the Garage page query loads it. */
export type Vehicle = NonNullable<NonNullable<GaragePageQuery$data['vehicles']['nodes']>[number]>

/** A gadget as the Garage page query loads it. */
export type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]>

/** A maintenance cycle of a bicycle or gadget. */
export type MaintenanceCycle = NonNullable<Vehicle['maintenanceCycles'][number]>
