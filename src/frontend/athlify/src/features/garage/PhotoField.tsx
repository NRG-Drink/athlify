import { Field, Flex, HStack, IconButton, Input, Stack, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPencil, LuTrash2 } from 'react-icons/lu'
import { EquipmentPhotoFrame } from './EquipmentPhotoFrame'
import type { EquipmentKind } from './garageTypes'
import { PHOTO_RATIOS } from './photoRatio'
import { useEquipmentPhotoUrl } from './useEquipmentPhotoUrl'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export interface PhotoChange {
  photoFile: File | null
  removePhoto: boolean
}

interface PhotoFieldProps {
  kind: EquipmentKind
  value: PhotoChange
  onChange: (value: PhotoChange) => void
  /** The stable id of the edited bicycle or gadget; a new bike has none yet. */
  uid: string | undefined
  hasPhoto: boolean
  name: string
}

export function PhotoField({ kind, value, onChange, uid, hasPhoto, name }: PhotoFieldProps) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const saved = useEquipmentPhotoUrl(kind, uid, hasPhoto)
  const chosen = preview && preview.file === value.photoFile ? preview.url : null
  const kept = hasPhoto && !value.removePhoto && !value.photoFile
  const shown = chosen !== null || kept
  const editLabel = t(shown ? 'garage.photo.change' : 'garage.photo.choose')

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
      <Input
        ref={inputRef}
        type="file"
        hidden
        accept={PHOTO_TYPES.join(',')}
        aria-label={t('garage.photo.choose')}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null
          event.target.value = ''
          if (!file) return
          const problem =
            file.size > MAX_PHOTO_BYTES
              ? 'garage.photo.fileTooLarge'
              : !PHOTO_TYPES.includes(file.type)
                ? 'garage.photo.unsupportedType'
                : null
          setError(problem ? t(problem) : null)
          if (!problem) select(file, false)
        }}
      />
      <HStack width="full" gap="3" align="start">
        <Flex flex="1" minW="0" wrap="wrap" gap="3">
          {[
            { ratio: PHOTO_RATIOS.wide, name: '16:9', decorative: false },
            { ratio: PHOTO_RATIOS.compact, name: '4:3', decorative: true },
          ].map((frame) => (
            <Stack key={frame.name} gap="1" align="start">
              <EquipmentPhotoFrame
                kind={kind}
                ratio={frame.ratio}
                w="auto"
                h="24"
                borderWidth="1px"
                borderColor="border"
                url={chosen ?? (kept ? saved.url : null)}
                alt={frame.decorative ? '' : t('garage.photo.label', { name })}
                onError={chosen ? undefined : saved.markFailed}
              />
              <Text textStyle="xs" color="fg.muted">
                {t('garage.photo.ratioView', { ratio: frame.name })}
              </Text>
            </Stack>
          ))}
        </Flex>
        <Stack gap="2">
          <IconButton
            type="button"
            variant="outline"
            aria-label={editLabel}
            title={editLabel}
            onClick={() => inputRef.current?.click()}
          >
            <LuPencil aria-hidden />
          </IconButton>
          {shown && (
            <IconButton
              type="button"
              variant="outline"
              colorPalette="red"
              aria-label={t('garage.photo.remove')}
              title={t('garage.photo.remove')}
              onClick={() => select(null, hasPhoto)}
            >
              <LuTrash2 aria-hidden />
            </IconButton>
          )}
        </Stack>
      </HStack>
      <Field.ErrorText>{error}</Field.ErrorText>
      {value.removePhoto && (
        <Text textStyle="sm" color="fg.muted">
          {t('garage.photo.removeSelected')}
        </Text>
      )}
    </Field.Root>
  )
}
