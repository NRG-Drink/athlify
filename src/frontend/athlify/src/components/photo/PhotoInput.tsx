import { Input } from '@chakra-ui/react'
import { useEffect, useImperativeHandle, useState, type Ref, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { PhotoCropDialog, type CropShape } from './PhotoCropDialog'
import { PHOTO_TYPES, photoProblemOf, type PhotoProblem } from './photoFile'

export interface PhotoCropper {
  /** Opens the crop dialog for a photo that is already at hand. */
  crop: (original: File, options?: { skipUnchanged: boolean }) => void
}

type PhotoInputProps = CropShape & {
  cropperRef?: Ref<PhotoCropper>
  /** Click it to open the file chooser. */
  inputRef: RefObject<HTMLInputElement | null>
  onProblem: (problem: PhotoProblem | null) => void
  /** The photo after cropping, and the file it was cut from. */
  onPhoto: (photo: File, original: File) => void
}

/** The hidden file input of a photo, with the check of the file and the crop step. */
export function PhotoInput({
  inputRef,
  cropperRef,
  onProblem,
  onPhoto,
  ...shape
}: PhotoInputProps) {
  const { t } = useTranslation()
  const [source, setSource] = useState<{
    file: File
    url: string
    skipUnchanged: boolean
  } | null>(null)
  const url = source?.url

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  const open = (file: File, skipUnchanged = false) =>
    setSource({ file, url: URL.createObjectURL(file), skipUnchanged })

  useImperativeHandle(cropperRef, () => ({
    crop: (original, options) => open(original, options?.skipUnchanged),
  }))

  return (
    <>
      <Input
        ref={inputRef}
        type="file"
        hidden
        accept={PHOTO_TYPES.join(',')}
        aria-label={t('photo.choose')}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          const problem = photoProblemOf(file)
          onProblem(problem)
          if (!problem) open(file)
        }}
      />
      {source && (
        <PhotoCropDialog
          {...shape}
          file={source.file}
          url={source.url}
          skipUnchanged={source.skipUnchanged}
          onCancel={() => setSource(null)}
          onCrop={(cropped) => {
            setSource(null)
            onPhoto(cropped, source.file)
          }}
        />
      )}
    </>
  )
}
