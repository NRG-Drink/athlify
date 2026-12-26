import { EquipmentPhotoFrame } from './EquipmentPhotoFrame'
import type { EquipmentKind } from './garageTypes'

interface EquipmentPhotoProps {
  kind: EquipmentKind
  photoId: string | null | undefined
}

export function EquipmentPhoto({ kind, photoId }: EquipmentPhotoProps) {
  return (
    <EquipmentPhotoFrame
      kind={kind}
      as="span"
      aria-hidden
      photoId={photoId}
      sizes="(min-width: 30em) 16.5rem, 72vw"
      alt=""
    />
  )
}
