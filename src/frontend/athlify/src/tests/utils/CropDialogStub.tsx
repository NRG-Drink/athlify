import { useEffect } from 'react'

/** Stands in for the crop dialog, which needs a browser that decodes images: keeps the whole file. */
export function CropDialogStub({ file, onCrop }: { file: File; onCrop: (file: File) => void }) {
  useEffect(() => onCrop(file), [file, onCrop])
  return null
}
