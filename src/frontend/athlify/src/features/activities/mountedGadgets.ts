import { isDeactivated } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'

/** A gadget as the pre-fill reads it: where it is mounted and when it can be used. */
export interface MountableGadget {
  id: string
  /** `YYYY-MM-DD`. */
  purchaseDate?: string | null
  /** `YYYY-MM-DD`. */
  deactivationDate?: string | null
  bikes: readonly { id: string }[]
}

export interface BikeChange {
  /** Empty or null for "no bicycle". */
  previousBikeId?: string | null
  nextBikeId?: string | null
  gadgetIds: readonly string[]
  gadgets: readonly MountableGadget[]
  activityDate: Date
  today?: Date
}

const mountedOn = (gadget: MountableGadget, bikeId: string | null | undefined) =>
  !!bikeId && gadget.bikes.some((bike) => bike.id === bikeId)

/**
 * The gadgets of an activity after its bicycle changed. The old bicycle's mounted gadgets leave, unless the
 * new bicycle has them too; the other gadgets stay. The new bicycle's mounted gadgets join, except those out of
 * service or bought after the activity date. Mounting is only a template: nothing is stored from it.
 */
export function gadgetIdsAfterBikeChange({
  previousBikeId,
  nextBikeId,
  gadgetIds,
  gadgets,
  activityDate,
  today = new Date(),
}: BikeChange): string[] {
  const byId = new Map(gadgets.map((gadget) => [gadget.id, gadget]))
  const todayKey = localDateKey(today)
  const activityKey = localDateKey(activityDate)

  const kept = gadgetIds.filter((id) => {
    const gadget = byId.get(id)
    return !gadget || !mountedOn(gadget, previousBikeId) || mountedOn(gadget, nextBikeId)
  })
  const added = gadgets
    .filter(
      (gadget) =>
        mountedOn(gadget, nextBikeId) &&
        !kept.includes(gadget.id) &&
        !isDeactivated(gadget, todayKey) &&
        (!gadget.purchaseDate || gadget.purchaseDate <= activityKey),
    )
    .map((gadget) => gadget.id)
  return [...kept, ...added]
}
