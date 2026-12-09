import { Box, Image } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuBike } from 'react-icons/lu'
import { useBikePhotoUrl } from './useBikePhotoUrl'

interface BicyclePhotoProps {
  uid: string
  hasPhoto: boolean
  name: string
  photoVersion: number
}

export function BicyclePhoto({ uid, hasPhoto, name, photoVersion }: BicyclePhotoProps) {
  const { t } = useTranslation()
  const { url, markFailed } = useBikePhotoUrl(uid, hasPhoto, photoVersion)

  return (
    <Box
      aspectRatio="16 / 9"
      display="grid"
      placeItems="center"
      overflow="hidden"
      bg="bg.subtle"
      borderRadius="l2"
      aria-label={t('garage.photo.label', { name })}
      role="img"
    >
      {url ? (
        <Image
          src={url}
          alt=""
          aria-hidden
          objectFit="contain"
          w="full"
          h="full"
          onError={markFailed}
        />
      ) : (
        <Box color="fg.muted" aria-hidden>
          <LuBike size="3rem" />
        </Box>
      )}
    </Box>
  )
}
