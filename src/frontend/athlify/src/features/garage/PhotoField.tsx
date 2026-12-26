import { Button, Field, Flex, Stack, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuImageUp, LuPencil, LuTrash2 } from 'react-icons/lu'
import { PhotoInput, type PhotoCropper } from '../../components/photo/PhotoInput'
import { PhotoViewer } from '../../components/photo/PhotoViewer'
import { loadPhoto } from '../../components/photo/photoRequests'
import { EquipmentPhotoFrame } from './EquipmentPhotoFrame'
import type { EquipmentKind } from './garageTypes'
import { PHOTO_RATIOS, photoRatioOf } from './photoRatio'

export interface PhotoChange {
  photoFile: File | null
  removePhoto: boolean
}

interface PhotoFieldProps {
  kind: EquipmentKind
  value: PhotoChange
  onChange: (value: PhotoChange) => void
  /** The saved photo of the edited bicycle or gadget. */
  photoId: string | null | undefined
  name: string
}

export function PhotoField({ kind, value, onChange, photoId, name }: PhotoFieldProps) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const cropperRef = useRef<PhotoCropper>(null)
  const [original, setOriginal] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const hasPhoto = photoId != null
  const chosen = preview && preview.file === value.photoFile ? preview.url : null
  const kept = hasPhoto && !value.removePhoto && !value.photoFile
  const shown = chosen !== null || kept
  const label = t('garage.photo.label', { name })
  const choose = () => inputRef.current?.click()
  const caption = (ratio: string) => (
    <Text textStyle="xs" color="fg.muted">
      {t('garage.photo.ratioView', { ratio })}
    </Text>
  )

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

  const cropAgain = async () => {
    setError(null)
    if (value.photoFile && original) {
      cropperRef.current?.crop(original)
      return
    }
    if (!photoId) return
    setLoading(true)
    try {
      cropperRef.current?.crop(await loadPhoto(photoId), { skipUnchanged: true })
    } catch {
      setError(t('photo.loadFailed'))
    } finally {
      setLoading(false)
    }
  }

  // Both views share one height, so they line up.
  const frame = (ratio: number, alt: string) => (
    <EquipmentPhotoFrame
      kind={kind}
      ratio={ratio}
      w="auto"
      h={{ base: '5.5rem', md: '9rem' }}
      borderWidth="1px"
      borderColor="border"
      previewUrl={chosen}
      photoId={kept ? photoId : null}
      sizes="16rem"
      alt={alt}
    />
  )

  return (
    <Field.Root invalid={!!error}>
      <PhotoInput
        inputRef={inputRef}
        cropperRef={cropperRef}
        aspectRatio={photoRatioOf(kind)}
        guideRatio={kind === 'bike' ? PHOTO_RATIOS.compact : undefined}
        onProblem={(problem) => setError(problem ? t(problem) : null)}
        onPhoto={(photo, source) => {
          setOriginal(source)
          select(photo, false)
        }}
      />
      {shown ? (
        <Flex direction={{ base: 'column', md: 'row' }} align="flex-start" gap="3" width="full">
          <Flex flex="1" wrap="wrap" gap="3">
            <Stack gap="1" align="start">
              <PhotoViewer photoId={kept ? photoId : null} previewUrl={chosen} label={label}>
                {frame(photoRatioOf(kind), label)}
              </PhotoViewer>
              {kind === 'bike' && caption('16:9')}
            </Stack>
            {kind === 'bike' && (
              <Stack gap="1" align="start">
                {frame(PHOTO_RATIOS.compact, '')}
                {caption('4:3')}
              </Stack>
            )}
          </Flex>
          <Flex direction={{ base: 'row', md: 'column' }} align="stretch" wrap="wrap" gap="2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              justifyContent="flex-start"
              loading={loading}
              onClick={() => void cropAgain()}
            >
              <LuPencil aria-hidden />
              {t('photo.cropAgain')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              justifyContent="flex-start"
              onClick={choose}
            >
              <LuImageUp aria-hidden />
              {t('garage.photo.change')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              justifyContent="flex-start"
              colorPalette="red"
              onClick={() => select(null, hasPhoto)}
            >
              <LuTrash2 aria-hidden />
              {t('garage.photo.remove')}
            </Button>
          </Flex>
        </Flex>
      ) : (
        <Flex
          direction="column"
          align="center"
          justify="center"
          gap="2"
          width="full"
          maxW="28rem"
          minH="10rem"
          p="4"
          borderWidth="1px"
          borderStyle="dashed"
          borderColor="border.emphasized"
          borderRadius="l2"
          bg="bg.subtle"
        >
          <Button type="button" variant="outline" size="sm" onClick={choose}>
            <LuImageUp aria-hidden />
            {t('garage.photo.choose')}
          </Button>
          <Text textStyle="xs" color="fg.muted">
            {t('photo.accepted')}
          </Text>
        </Flex>
      )}
      <Field.ErrorText>{error}</Field.ErrorText>
      {value.removePhoto && (
        <Text textStyle="sm" color="fg.muted">
          {t('garage.photo.removeSelected')}
        </Text>
      )}
    </Field.Root>
  )
}
