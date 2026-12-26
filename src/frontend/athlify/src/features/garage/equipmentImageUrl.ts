export type ImageSize = 'thumb' | 'card' | 'full'

export const equipmentImageUrl = (photoId: string, size: ImageSize) =>
  `/api/images/${encodeURIComponent(photoId)}?size=${size}`

/** The stored sizes by their longest edge, for the browser to choose from. */
export const equipmentImageSrcSet = (photoId: string) =>
  (
    [
      ['thumb', 160],
      ['card', 640],
      ['full', 1920],
    ] as const
  )
    .map(([size, width]) => `${equipmentImageUrl(photoId, size)} ${width}w`)
    .join(', ')
