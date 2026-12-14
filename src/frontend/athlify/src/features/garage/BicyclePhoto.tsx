import { BicyclePhotoFrame } from './BicyclePhotoFrame'
import { useBikePhotoUrl } from './useBikePhotoUrl'

interface BicyclePhotoProps {
  uid: string
  hasPhoto: boolean
  photoVersion: number
}

export function BicyclePhoto({ uid, hasPhoto, photoVersion }: BicyclePhotoProps) {
  const { url, markFailed } = useBikePhotoUrl(uid, hasPhoto, photoVersion)

  return <BicyclePhotoFrame as="span" aria-hidden url={url} alt="" onError={markFailed} />
}
