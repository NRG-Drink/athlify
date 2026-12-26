/** The stored sizes by their longest edge in pixels. */
const IMAGE_SIZES = [200, 600, 1200, 2560] as const

export type ImageSize = (typeof IMAGE_SIZES)[number]

export const imageUrl = (photoId: string, size: ImageSize) =>
  `/api/images/${encodeURIComponent(photoId)}?size=${size}`

/** Every stored size, for the browser to choose from. */
export const imageSrcSet = (photoId: string) =>
  IMAGE_SIZES.map((size) => `${imageUrl(photoId, size)} ${size}w`).join(', ')
