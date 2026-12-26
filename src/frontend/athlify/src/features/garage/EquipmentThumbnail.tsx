import { Box } from '@chakra-ui/react'
import { LuBike, LuWatch } from 'react-icons/lu'
import type { EquipmentKind } from './garageTypes'
import { PHOTO_RATIOS } from './photoRatio'
import { StoredImage } from '../../components/photo/StoredImage'

interface EquipmentThumbnailProps {
  kind: EquipmentKind
  photoId: string | null | undefined
  /** Fill the parent instead of the small default size. */
  fill?: boolean
}

/** The photo of a bicycle or gadget beside its name, or the icon of its kind. */
export function EquipmentThumbnail({ kind, photoId, fill }: EquipmentThumbnailProps) {
  const Icon = kind === 'bike' ? LuBike : LuWatch
  return (
    <Box
      data-thumbnail
      w={fill ? 'full' : undefined}
      h={fill ? undefined : '8'}
      aspectRatio={PHOTO_RATIOS.compact}
      borderRadius="l2"
      overflow="hidden"
      flexShrink={0}
      display="grid"
      placeItems="center"
      aria-hidden
    >
      {photoId ? (
        <StoredImage photoId={photoId} alt="" objectFit="cover" fallback={<Icon />} />
      ) : (
        <Icon />
      )}
    </Box>
  )
}
