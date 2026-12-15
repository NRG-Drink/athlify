import { Box, Image, type BoxProps } from '@chakra-ui/react'
import { LuBike } from 'react-icons/lu'

type BicyclePhotoFrameProps = BoxProps & {
  url: string | null
  /** Empty when the photo is decorative. */
  alt: string
  onError?: () => void
}

/** The panel a bike photo is shown in, whole at its own ratio, or a bike icon without one. */
export function BicyclePhotoFrame({ url, alt, onError, ...props }: BicyclePhotoFrameProps) {
  return (
    <Box
      h="32"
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
        <Image src={url} alt={alt} objectFit="contain" w="full" h="full" onError={onError} />
      ) : (
        <Box as="span" color="fg.muted">
          <LuBike size="3rem" aria-hidden />
        </Box>
      )}
    </Box>
  )
}
