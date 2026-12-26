import { Input } from '@chakra-ui/react'
import { useEffect, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { PhotoCropDialog, type CropShape } from './PhotoCropDialog'
import { PHOTO_TYPES, photoProblemOf, type PhotoProblem } from './photoFile'

type PhotoInputProps = CropShape & {
  /** Click it to open the file chooser. */
  inputRef: RefObject<HTMLInputElement | null>
  onProblem: (problem: PhotoProblem | null) => void
  /** The chosen photo after cropping. */
  onPhoto: (photo: File) => void
}

/** The hidden file input of a photo, with the check of the file and the crop step. */
export function PhotoInput({ inputRef, onProblem, onPhoto, ...shape }: PhotoInputProps) {
  const { t } = useTranslation()
  const [source, setSource] = useState<{ file: File; url: string } | null>(null)
  const url = source?.url

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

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
          if (!problem) setSource({ file, url: URL.createObjectURL(file) })
        }}
      />
      {source && (
        <PhotoCropDialog
          {...shape}
          file={source.file}
          url={source.url}
          onCancel={() => setSource(null)}
          onCrop={(cropped) => {
            setSource(null)
            onPhoto(cropped)
          }}
        />
      )}
    </>
  )
}
