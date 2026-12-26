import { useEffect, useState } from 'react'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import { nextMaintenance, type NextMaintenance } from './maintenance'
import type { useEquipmentPreviewQuery } from './__generated__/useEquipmentPreviewQuery.graphql'

const previewQuery = graphql`
  query useEquipmentPreviewQuery($id: ID!) {
    node(id: $id) {
      __typename
      ... on Equipment {
        uid
        brand
        model
        nickname
        maintenanceCycles {
          id
          status
          intervalDistance
          intervalDays
          distanceSinceService
          daysSinceService
        }
      }
      ... on Bike {
        photoId
      }
      ... on Gadget {
        photoId
      }
    }
  }
`

/** What the preview card shows of a bicycle or gadget. */
export interface EquipmentPreview {
  uid: string
  brand: string
  model: string
  nickname: string | null
  photoId: string | null
  nextMaintenance: NextMaintenance | null
}

/** Loads the item once `enabled` turns true and keeps it, so a repeated open makes no request. */
export function useEquipmentPreview(id: string, enabled: boolean): EquipmentPreview | null {
  const environment = useRelayEnvironment()
  const [preview, setPreview] = useState<{ id: string; value: EquipmentPreview } | null>(null)

  useEffect(() => {
    if (!enabled) return
    const subscription = fetchQuery<useEquipmentPreviewQuery>(
      environment,
      previewQuery,
      { id },
      { fetchPolicy: 'store-or-network' },
    ).subscribe({
      next: ({ node }) => {
        if (!node || !('brand' in node) || node.brand == null) return
        setPreview({
          id,
          value: {
            uid: node.uid ?? '',
            brand: node.brand,
            model: node.model ?? '',
            nickname: node.nickname ?? null,
            photoId: 'photoId' in node && typeof node.photoId === 'string' ? node.photoId : null,
            nextMaintenance: nextMaintenance(node.maintenanceCycles ?? []),
          },
        })
      },
      error: () => undefined,
    })
    return () => subscription.unsubscribe()
  }, [environment, id, enabled])

  return preview?.id === id ? preview.value : null
}
