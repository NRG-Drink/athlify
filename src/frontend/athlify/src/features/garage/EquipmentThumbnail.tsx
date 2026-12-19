import { Box, Image } from '@chakra-ui/react'
import { LuBike, LuWatch } from 'react-icons/lu'
import type { EquipmentKind } from './garageTypes'
import { PHOTO_RATIOS } from './photoRatio'
import { useEquipmentPhotoUrl } from './useEquipmentPhotoUrl'

interface EquipmentThumbnailProps {
  kind: EquipmentKind
  uid: string | undefined
  hasPhoto: boolean
  photoVersion?: number
  /** Fill the parent instead of the small default size. */
  fill?: boolean
}

/** The photo of a bicycle or gadget beside its name, or the icon of its kind. */
export function EquipmentThumbnail({
  kind,
  uid,
  hasPhoto,
  photoVersion,
  fill,
}: EquipmentThumbnailProps) {
  const { url, markFailed } = useEquipmentPhotoUrl(kind, uid, hasPhoto, photoVersion)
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
      {url ? (
        <Image src={url} alt="" boxSize="full" objectFit="cover" onError={markFailed} />
      ) : (
        <Icon />
      )}
    </Box>
  )
}
