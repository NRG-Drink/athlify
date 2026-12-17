import { EquipmentPhotoFrame } from './EquipmentPhotoFrame'
import type { EquipmentKind } from './garageTypes'
import { useEquipmentPhotoUrl } from './useEquipmentPhotoUrl'

interface EquipmentPhotoProps {
  kind: EquipmentKind
  uid: string
  hasPhoto: boolean
  photoVersion: number
}

export function EquipmentPhoto({ kind, uid, hasPhoto, photoVersion }: EquipmentPhotoProps) {
  const { url, markFailed } = useEquipmentPhotoUrl(kind, uid, hasPhoto, photoVersion)

  return (
    <EquipmentPhotoFrame kind={kind} as="span" aria-hidden url={url} alt="" onError={markFailed} />
  )
}
