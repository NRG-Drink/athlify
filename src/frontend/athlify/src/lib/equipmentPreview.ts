import { graphql, readInlineData } from 'react-relay'
import type {
  equipmentPreview_item$data,
  equipmentPreview_item$key,
} from './__generated__/equipmentPreview_item.graphql'

/** What a chip or preview card needs of a bicycle or gadget; spread it wherever equipment is referenced. */
const equipmentPreview = graphql`
  fragment equipmentPreview_item on Equipment @inline {
    __typename
    id
    brand
    model
    nickname
    deactivationDate
  }
`

/** A bicycle or gadget as a reference from another record. */
export type EquipmentPreview = equipmentPreview_item$data

export function readEquipmentPreview(key: equipmentPreview_item$key): EquipmentPreview {
  return readInlineData(equipmentPreview, key)
}
