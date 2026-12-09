/** A bicycle or gadget as the Events grid shows and picks it. */
export type EventEquipmentRecord = {
  readonly __typename: string
  readonly id: string
  readonly brand: string
  readonly model: string
  readonly nickname: string | null | undefined
  readonly deactivationDate: string | null | undefined
}

/** The equipment link of an Event as the API takes it: a bicycle id or a gadget id, never both. */
export function equipmentLinkInput(equipment: { __typename: string; id: string } | null | undefined) {
  return {
    bikeId: equipment?.__typename === 'Bike' ? equipment.id : null,
    gadgetId: equipment?.__typename === 'Gadget' ? equipment.id : null,
  }
}
