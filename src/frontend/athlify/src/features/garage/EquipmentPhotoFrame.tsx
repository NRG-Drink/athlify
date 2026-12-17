import { Box, Image, type BoxProps } from '@chakra-ui/react'
import { LuBike, LuWatch } from 'react-icons/lu'
import type { EquipmentKind } from './garageTypes'
import { photoFitOf, photoRatioOf } from './photoRatio'

type EquipmentPhotoFrameProps = BoxProps & {
  kind: EquipmentKind
  /** Overrides the ratio of the kind. */
  ratio?: number
  url: string | null
  /** Empty when the photo is decorative. */
  alt: string
  onError?: () => void
}

/** The panel a photo is shown in, whole at its own ratio, or the icon of the kind without one. */
export function EquipmentPhotoFrame({
  kind,
  ratio,
  url,
  alt,
  onError,
  ...props
}: EquipmentPhotoFrameProps) {
  const Icon = kind === 'bike' ? LuBike : LuWatch
  const frameRatio = ratio ?? photoRatioOf(kind)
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
      {url ? (
        <Image
          src={url}
          alt={alt}
          objectFit={photoFitOf(frameRatio)}
          w="full"
          h="full"
          onError={onError}
        />
      ) : (
        <Box as="span" color="fg.muted">
          <Icon size="3rem" aria-hidden />
        </Box>
      )}
    </Box>
  )
}
