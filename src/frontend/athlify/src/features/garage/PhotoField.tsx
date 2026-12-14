import { Field, HStack, IconButton, Image, Input, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuTrash2 } from 'react-icons/lu'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export interface PhotoChange {
  photoFile: File | null
  removePhoto: boolean
}

interface PhotoFieldProps {
  value: PhotoChange
  onChange: (value: PhotoChange) => void
  hasPhoto: boolean
  name: string
}

export function PhotoField({ value, onChange, hasPhoto, name }: PhotoFieldProps) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null)
  const previewUrlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  const select = (file: File | null, removePhoto: boolean) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = file ? URL.createObjectURL(file) : null
    setPreview(file && previewUrlRef.current ? { file, url: previewUrlRef.current } : null)
    onChange({ photoFile: file, removePhoto })
  }

  return (
    <Field.Root invalid={!!error}>
      <Field.Label>{t('garage.photo.choose')}</Field.Label>
      <HStack width="full">
        <Input
          type="file"
          accept={PHOTO_TYPES.join(',')}
          aria-label={t('garage.photo.choose')}
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null
            const problem =
              file && file.size > MAX_PHOTO_BYTES
                ? 'garage.photo.fileTooLarge'
                : file && !PHOTO_TYPES.includes(file.type)
                  ? 'garage.photo.unsupportedType'
                  : null
            setError(problem ? t(problem) : null)
            if (problem) event.currentTarget.value = ''
            else select(file, false)
          }}
        />
        {hasPhoto && !value.removePhoto && (
          <IconButton
            type="button"
            variant="outline"
            colorPalette="red"
            aria-label={t('garage.photo.remove')}
            title={t('garage.photo.remove')}
            onClick={() => select(null, true)}
          >
            <LuTrash2 aria-hidden />
          </IconButton>
        )}
      </HStack>
      <Field.ErrorText>{error}</Field.ErrorText>
      {preview && preview.file === value.photoFile && (
        <Image
          src={preview.url}
          alt={t('garage.photo.label', { name })}
          maxW="full"
          maxH="48"
          objectFit="contain"
        />
      )}
      {value.removePhoto && (
        <Text textStyle="sm" color="fg.muted">
          {t('garage.photo.removeSelected')}
        </Text>
      )}
    </Field.Root>
  )
}
