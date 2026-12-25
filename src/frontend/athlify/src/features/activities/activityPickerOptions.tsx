import type { PickerOption } from '../../components/entity-picker/pickerRows'
import { TagChips } from '../../components/TagChips'
import { TagDot } from '../../components/TagDot'
import { equipmentLabel } from '../../lib/equipment'
import { EquipmentThumbnail } from '../garage/EquipmentThumbnail'

/** The options of a picker: the loaded records plus the current ones that are not among them. */
export function selectionOptions<T extends { id: string }>(
  records: readonly T[],
  current: readonly T[],
  optionFor: (record: T) => Omit<PickerOption, 'id'>,
): PickerOption[] {
  const loaded = new Set(records.map(({ id }) => id))
  const options = [...records, ...current.filter(({ id }) => !loaded.has(id))]
  return options.map((record) => ({ id: record.id, ...optionFor(record) }))
}

export const typeOption = ({
  id,
  name,
  color,
}: {
  id: string
  name: string
  color?: string | null
}) => ({
  label: name,
  visual: <TagDot id={id} color={color} />,
  chip: <TagChips tags={[{ id, name, color }]} />,
})

export const bikeOption = (bike: {
  brand: string
  model: string
  nickname?: string | null
  uid?: string
  hasPhoto?: boolean
}) => ({
  label: equipmentLabel(bike),
  visual: <EquipmentThumbnail kind="bike" uid={bike.uid} hasPhoto={bike.hasPhoto ?? false} />,
})

export const gadgetOption = (gadget: {
  brand: string
  model: string
  nickname?: string | null
  uid?: string
  hasPhoto?: boolean
}) => ({
  label: equipmentLabel(gadget),
  visual: <EquipmentThumbnail kind="gadget" uid={gadget.uid} hasPhoto={gadget.hasPhoto ?? false} />,
})

export const tagOption = ({
  id,
  name,
  color,
}: {
  id: string
  name: string
  color?: string | null
}) => ({
  label: name,
  visual: <TagDot id={id} color={color} />,
})

/** A type created in a picker starts gray, as the server creates it. */
export const createdTypeVisual = (id: string) => <TagDot id={id} color="GRAY" />

export const createdTagVisual = (id: string) => <TagDot id={id} />
