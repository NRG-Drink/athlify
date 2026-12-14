import { Box, Image } from '@chakra-ui/react'
import { LuBike } from 'react-icons/lu'
import { useBikePhotoUrl } from './useBikePhotoUrl'

interface BicyclePhotoProps {
  uid: string
  hasPhoto: boolean
  photoVersion: number
}

export function BicyclePhoto({ uid, hasPhoto, photoVersion }: BicyclePhotoProps) {
  const { url, markFailed } = useBikePhotoUrl(uid, hasPhoto, photoVersion)

  return (
    <Box
      as="span"
      aria-hidden
      h="32"
      flexShrink="0"
      display="grid"
      placeItems="center"
      overflow="hidden"
      bg="bg.subtle"
      borderRadius="l2"
    >
      {url ? (
        <Image src={url} alt="" objectFit="contain" w="full" h="full" onError={markFailed} />
      ) : (
        <Box as="span" color="fg.muted">
          <LuBike size="3rem" />
        </Box>
      )}
    </Box>
  )
}
