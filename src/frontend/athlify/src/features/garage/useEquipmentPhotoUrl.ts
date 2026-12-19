import { useEffect, useState } from 'react'
import { getEquipmentPhoto, type PhotoOwnerKind } from './equipmentPhotoApi'

export function useEquipmentPhotoUrl(
  kind: PhotoOwnerKind,
  uid: string | undefined,
  hasPhoto: boolean,
  photoVersion = 0,
) {
  const [photo, setPhoto] = useState<{ uid: string; url: string | null; failed: boolean }>()

  useEffect(() => {
    const controller = new AbortController()
    let objectUrl: string | null = null

    if (hasPhoto && uid) {
      void getEquipmentPhoto(kind, uid, controller.signal)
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
  }, [hasPhoto, kind, photoVersion, uid])

  const currentPhoto = photo && photo.uid === uid ? photo : null
  const url = hasPhoto && !currentPhoto?.failed ? (currentPhoto?.url ?? null) : null
  const markFailed = () => {
    if (uid) setPhoto({ uid, url: null, failed: true })
  }

  return { url, markFailed }
}
