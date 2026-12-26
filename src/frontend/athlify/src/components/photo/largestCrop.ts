/** The largest centred rectangle of a ratio inside a box, so that nothing is cut off unasked. */
export function largestCrop(width: number, height: number, aspectRatio: number) {
  const cropWidth = Math.min(width, height * aspectRatio)
  const cropHeight = cropWidth / aspectRatio
  return {
    x: (width - cropWidth) / 2,
    y: (height - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
  }
}
