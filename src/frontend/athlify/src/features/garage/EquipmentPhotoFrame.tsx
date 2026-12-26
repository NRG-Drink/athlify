import { Box, Image, type BoxProps } from '@chakra-ui/react'
import { LuBike, LuWatch } from 'react-icons/lu'
import type { EquipmentKind } from './garageTypes'
import { photoFitOf, photoRatioOf } from './photoRatio'
import { StoredImage } from '../../components/photo/StoredImage'

type EquipmentPhotoFrameProps = BoxProps & {
  kind: EquipmentKind
  /** Overrides the ratio of the kind. */
  ratio?: number
  photoId: string | null | undefined
  /** A photo that is chosen but not saved yet, shown instead of the stored one. */
  previewUrl?: string | null
  sizes: string
  /** Empty when the photo is decorative. */
  alt: string
}

/** The panel a photo is shown in, whole at its own ratio, or the icon of the kind without one. */
export function EquipmentPhotoFrame({
  kind,
  ratio,
  photoId,
  previewUrl,
  sizes,
  alt,
  ...props
}: EquipmentPhotoFrameProps) {
  const Icon = kind === 'bike' ? LuBike : LuWatch
  const frameRatio = ratio ?? photoRatioOf(kind)
  const fit = photoFitOf(frameRatio)
  const icon = (
    <Box as="span" color="fg.muted">
      <Icon size="3rem" aria-hidden />
    </Box>
  )
  return (
    <Box
      w="full"
      aspectRatio={frameRatio}
      flexShrink="0"
      display="grid"
      gridTemplateRows="minmax(0, 1fr)"
      gridTemplateColumns="minmax(0, 1fr)"
      placeItems="center"
      overflow="hidden"
      bg="bg.subtle"
      borderRadius="l2"
      {...props}
    >
      {previewUrl ? (
        <Image src={previewUrl} alt={alt} objectFit={fit} w="full" h="full" />
      ) : photoId ? (
        <StoredImage photoId={photoId} sizes={sizes} alt={alt} objectFit={fit} fallback={icon} />
      ) : (
        icon
      )}
    </Box>
  )
}
