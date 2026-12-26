export const MAX_PHOTO_BYTES = 50 * 1024 * 1024
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** The longest edge of a cropped photo; the largest size the server stores. */
export const MAX_CROP_EDGE = 2560

const JPEG_QUALITY = 0.9
const WEBP_QUALITY = 0.9

export type PhotoProblem = 'photo.fileTooLarge' | 'photo.unsupportedType'

export function photoProblemOf(file: File): PhotoProblem | null {
  if (file.size > MAX_PHOTO_BYTES) return 'photo.fileTooLarge'
  return PHOTO_TYPES.includes(file.type) ? null : 'photo.unsupportedType'
}

/** PNG and WebP keep their kind and with it their transparency; a JPEG stays a JPEG. */
export const croppedOutputOf = (source: File) =>
  source.type === 'image/png'
    ? { type: 'image/png', quality: 1 }
    : source.type === 'image/webp'
      ? { type: 'image/webp', quality: WEBP_QUALITY }
      : { type: 'image/jpeg', quality: JPEG_QUALITY }

/** A photo drawn by the browser, named after what it could encode: Safari gives PNG for WebP. */
export const drawnPhotoOf = (blob: Blob, requestedType: string) => {
  const type = blob.type || requestedType
  return new File([blob], `photo.${type === 'image/jpeg' ? 'jpg' : type.slice('image/'.length)}`, {
    type,
  })
}
