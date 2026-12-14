import { Box, Image } from '@chakra-ui/react'
import { LuBike } from 'react-icons/lu'
import { useBikePhotoUrl } from './useBikePhotoUrl'

interface BikeThumbnailProps {
  uid: string | undefined
  hasPhoto: boolean
}

/** The photo of a bike beside its name, or a bike icon. */
export function BikeThumbnail({ uid, hasPhoto }: BikeThumbnailProps) {
  const { url, markFailed } = useBikePhotoUrl(uid, hasPhoto)
  return (
    <Box data-thumbnail boxSize="8" flexShrink={0} display="grid" placeItems="center" aria-hidden>
      {url ? (
        <Image src={url} alt="" boxSize="full" objectFit="contain" onError={markFailed} />
      ) : (
        <LuBike />
      )}
    </Box>
  )
}
