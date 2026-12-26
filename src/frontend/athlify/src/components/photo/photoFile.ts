export const MAX_PHOTO_BYTES = 20 * 1024 * 1024
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** The longest edge of a cropped photo; the server stores nothing larger than 1920 px. */
export const MAX_CROP_EDGE = 2560

const JPEG_QUALITY = 0.9

export type PhotoProblem = 'photo.fileTooLarge' | 'photo.unsupportedType'

export function photoProblemOf(file: File): PhotoProblem | null {
  if (file.size > MAX_PHOTO_BYTES) return 'photo.fileTooLarge'
  return PHOTO_TYPES.includes(file.type) ? null : 'photo.unsupportedType'
}

/** PNG stays PNG to keep its transparency; everything else becomes a JPEG. */
export const croppedOutputOf = (source: File) =>
  source.type === 'image/png'
    ? { type: 'image/png', name: 'photo.png', quality: 1 }
    : { type: 'image/jpeg', name: 'photo.jpg', quality: JPEG_QUALITY }
