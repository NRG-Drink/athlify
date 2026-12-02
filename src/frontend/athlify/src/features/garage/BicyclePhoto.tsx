import { Box, Image } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike } from 'react-icons/lu'
import { getVehiclePhoto } from './vehiclePhotoApi'

interface BicyclePhotoProps {
  uid: string
  hasPhoto: boolean
  name: string
  photoVersion: number
}

export function BicyclePhoto({ uid, hasPhoto, name, photoVersion }: BicyclePhotoProps) {
  const { t } = useTranslation()
  const [photo, setPhoto] = useState<{ uid: string; url: string | null; failed: boolean }>()

  useEffect(() => {
    const controller = new AbortController()
    let objectUrl: string | null = null

    if (hasPhoto) {
      void getVehiclePhoto(uid, controller.signal)
        .then((blob) => {
          objectUrl = blob ? URL.createObjectURL(blob) : null
          setPhoto({ uid, url: objectUrl, failed: !blob })
        })
        .catch(() => {
          if (!controller.signal.aborted) setPhoto({ uid, url: null, failed: true })
        })
    }

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [hasPhoto, photoVersion, uid])

  const currentPhoto = photo?.uid === uid ? photo : null
  const url = hasPhoto && !currentPhoto?.failed ? currentPhoto?.url : null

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
      {url && !currentPhoto?.failed ? (
        <Image
          src={url}
          alt=""
          aria-hidden
          objectFit="contain"
          w="full"
          h="full"
          onError={() => setPhoto({ uid, url: null, failed: true })}
        />
      ) : (
        <Box color="fg.muted" aria-hidden>
          <LuBike size="3rem" />
        </Box>
      )}
    </Box>
  )
}
