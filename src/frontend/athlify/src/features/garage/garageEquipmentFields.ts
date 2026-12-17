import { graphql, readInlineData } from 'react-relay'
import type {
  garageEquipmentFields_item$data,
  garageEquipmentFields_item$key,
} from './__generated__/garageEquipmentFields_item.graphql'

/** The fields every bicycle and gadget has, shared by each selection of the Garage query. */
const garageEquipmentFields = graphql`
  fragment garageEquipmentFields_item on Equipment @inline {
    id
    brand
    model
    nickname
    purchaseDate
    deactivationDate
    description
    price
    source
    ... on Bike {
      gadgets {
        id
        brand
        model
        nickname
        deactivationDate
      }
    }
    tags {
      id
      name
      color
    }
    maintenanceCycles {
      id
      name
      intervalDistance
      intervalDays
      lastServiceDate
      description
      distanceSinceService
      daysSinceService
      status
      bike {
        id
      }
      gadget {
        id
      }
    }
  }
`

/** Adds the shared fields to a bicycle or gadget node of the Garage query. */
export function withEquipmentFields<Node extends garageEquipmentFields_item$key>(
  node: Node,
): Node & garageEquipmentFields_item$data {
  return { ...node, ...readInlineData(garageEquipmentFields, node) }
}
