import { croppedOutputOf } from './photoFile'

/** Keeps the canvas within what phones can draw, above the largest stored size. */
const MAX_ROTATED_EDGE = 4096

/** High, because the crop encodes the rotated copy once more. */
const ROTATED_QUALITY = 0.95

/** A copy of the photo turned by 90 degrees, clockwise for 1 and counterclockwise for -1. */
export async function rotatePhoto(photo: File, quarterTurn: 1 | -1): Promise<File> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' })
  try {
    const scale = Math.min(1, MAX_ROTATED_EDGE / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = height
    canvas.height = width
    const context = canvas.getContext('2d')
    if (!context) throw new Error('The browser cannot draw the photo.')
    context.translate(height / 2, width / 2)
    context.rotate((quarterTurn * Math.PI) / 2)
    context.drawImage(bitmap, -width / 2, -height / 2, width, height)
    const { type, name } = croppedOutputOf(photo)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, ROTATED_QUALITY),
    )
    if (!blob) throw new Error('The photo could not be rotated.')
    return new File([blob], name, { type })
  } finally {
    bitmap.close()
  }
}
