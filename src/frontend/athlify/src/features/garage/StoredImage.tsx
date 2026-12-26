import { Image, type ImageProps } from '@chakra-ui/react'
import { useState, type ReactNode } from 'react'
import { refreshAccessToken } from '../../auth/refresh'
import { equipmentImageSrcSet, equipmentImageUrl } from './equipmentImageUrl'

type StoredImageProps = Pick<ImageProps, 'alt' | 'objectFit'> & {
  photoId: string
  /** The `sizes` of the image; without it only the thumbnail is loaded. */
  sizes?: string
  fallback: ReactNode
}

/** A stored photo the browser loads itself, signed in by the image cookie. */
export function StoredImage({ photoId, sizes, fallback, ...props }: StoredImageProps) {
  const [load, setLoad] = useState({ photoId, attempt: 0, failed: false })
  const current = load.photoId === photoId ? load : { photoId, attempt: 0, failed: false }
  if (current.failed) return fallback

  const fail = () => setLoad({ ...current, failed: true })
  const retryOnce = () => {
    if (current.attempt > 0) {
      fail()
      return
    }
    void refreshAccessToken().then(
      (token) => (token ? setLoad({ ...current, attempt: 1 }) : fail()),
      fail,
    )
  }

  return (
    <Image
      key={`${photoId}-${current.attempt}`}
      loading="lazy"
      decoding="async"
      sizes={sizes}
      srcSet={sizes ? equipmentImageSrcSet(photoId) : undefined}
      src={equipmentImageUrl(photoId, sizes ? 'card' : 'thumb')}
      boxSize="full"
      onError={retryOnce}
      {...props}
    />
  )
}
