import { ImageCropper, useImageCropper } from '@ark-ui/react/image-cropper'
import { Box, Button, chakra, Dialog, HStack, IconButton, Portal, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuRotateCcw, LuRotateCw } from 'react-icons/lu'
import { largestCrop } from './largestCrop'
import { croppedOutputOf, MAX_CROP_EDGE } from './photoFile'
import { rotatePhoto } from './rotatePhoto'

export interface CropShape {
  aspectRatio: number
  round?: boolean
  /** A narrower ratio that is also shown, marked inside the crop area. */
  guideRatio?: number
}

type PhotoCropDialogProps = CropShape & {
  file: File
  /** The object URL of the file. */
  url: string
  onCrop: (cropped: File) => void
  onCancel: () => void
}

const Root = chakra(ImageCropper.RootProvider)
const Viewport = chakra(ImageCropper.Viewport)
const Picture = chakra(ImageCropper.Image)
const Selection = chakra(ImageCropper.Selection)

export function PhotoCropDialog({ file, url, onCancel, ...shape }: PhotoCropDialogProps) {
  const { t } = useTranslation()
  const [photo, setPhoto] = useState({ file, url })
  const [rotating, setRotating] = useState(false)
  const [rotationFailed, setRotationFailed] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (photo.url === url) return
    return () => URL.revokeObjectURL(photo.url)
  }, [photo.url, url])

  const rotate = async (quarterTurn: 1 | -1) => {
    if (rotating) return
    setRotating(true)
    setRotationFailed(false)
    try {
      const rotated = await rotatePhoto(photo.file, quarterTurn)
      setPhoto({ file: rotated, url: URL.createObjectURL(rotated) })
    } catch {
      setRotationFailed(true)
    } finally {
      setRotating(false)
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(details) => !details.open && onCancel()}
      placement={{ base: 'bottom', sm: 'center' }}
      size="lg"
      motionPreset="none"
      closeOnInteractOutside={false}
      initialFocusEl={() => contentRef.current}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content ref={contentRef} colorPalette="brand">
            <Dialog.Header justifyContent="space-between" alignItems="center">
              <Dialog.Title>{t('photo.crop.title')}</Dialog.Title>
              <HStack>
                <IconButton
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-disabled={rotating}
                  aria-label={t('photo.crop.rotateLeft')}
                  title={t('photo.crop.rotateLeft')}
                  onClick={() => void rotate(-1)}
                >
                  <LuRotateCcw aria-hidden />
                </IconButton>
                <IconButton
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-disabled={rotating}
                  aria-label={t('photo.crop.rotateRight')}
                  title={t('photo.crop.rotateRight')}
                  onClick={() => void rotate(1)}
                >
                  <LuRotateCw aria-hidden />
                </IconButton>
              </HStack>
            </Dialog.Header>
            {rotationFailed && (
              <Text textStyle="sm" color="fg.error" role="alert" px="6">
                {t('photo.crop.rotateFailed')}
              </Text>
            )}
            <CropArea key={photo.url} {...shape} {...photo} onCancel={onCancel} />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}

/** The cropper of one photo with its actions; a rotated photo gets a new one. */
function CropArea({
  file,
  url,
  aspectRatio,
  round = false,
  guideRatio,
  onCrop,
  onCancel,
}: PhotoCropDialogProps) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  const cropper = useImageCropper({
    aspectRatio,
    cropShape: round ? 'circle' : 'rectangle',
    translations: {
      rootLabel: t('photo.crop.title'),
      rootRoleDescription: t('photo.crop.role'),
      previewLoading: t('photo.crop.loading'),
      previewDescription: () => t('photo.crop.instructions'),
      selectionLabel: () => t('photo.crop.selection'),
      selectionRoleDescription: t('photo.crop.selectionRole'),
      selectionInstructions: t('photo.crop.instructions'),
      selectionValueText: ({ width, height }) =>
        t('photo.crop.selectionSize', { width: Math.round(width), height: Math.round(height) }),
    },
  })

  const viewportRef = useRef<HTMLDivElement>(null)
  const sized = useRef(false)

  useEffect(() => {
    const viewport = viewportRef.current
    if (sized.current || !viewport?.clientWidth || !cropper.crop.width) return
    sized.current = true
    cropper.setCrop(largestCrop(viewport.clientWidth, viewport.clientHeight, aspectRatio))
  })

  const apply = async () => {
    const output = croppedOutputOf(file)
    const blob = await cropper.getCroppedImage({
      type: output.type,
      quality: output.quality,
      maxSize: { width: MAX_CROP_EDGE, height: MAX_CROP_EDGE },
    })
    if (blob instanceof Blob) onCrop(new File([blob], output.name, { type: output.type }))
    else setFailed(true)
  }

  return (
    <>
      <Dialog.Body display="flex" flexDirection="column" gap="3">
        <Root value={cropper} display="flex" justifyContent="center">
          <Viewport ref={viewportRef} maxW="full" bg="bg.subtle">
            <Picture src={url} alt="" display="block" maxW="full" maxH="60dvh" />
            <Selection
              borderWidth="2px"
              borderColor="white"
              borderRadius={round ? 'full' : undefined}
              boxShadow="0 0 0 9999px rgba(0, 0, 0, 0.55)"
              cursor="move"
              focusVisibleRing="outside"
            >
              {guideRatio !== undefined && (
                <Box
                  aria-hidden
                  position="absolute"
                  insetY="0"
                  insetX={`${((1 - guideRatio / aspectRatio) / 2) * 100}%`}
                  borderXWidth="1px"
                  borderStyle="dashed"
                  borderColor="white"
                  pointerEvents="none"
                />
              )}
              {ImageCropper.handles.map((position) => (
                <ImageCropper.Handle key={position} position={position} asChild>
                  <chakra.div boxSize="6" display="grid">
                    <Box
                      placeSelf="center"
                      boxSize="3"
                      bg="white"
                      borderWidth="1px"
                      borderColor="blackAlpha.600"
                      borderRadius="full"
                    />
                  </chakra.div>
                </ImageCropper.Handle>
              ))}
            </Selection>
          </Viewport>
        </Root>
        <Text textStyle="sm" color="fg.muted">
          {t('photo.crop.instructions')}
          {guideRatio !== undefined && ` ${t('photo.crop.guide')}`}
        </Text>
        {failed && (
          <Text textStyle="sm" color="fg.error" role="alert">
            {t('photo.crop.failed')}
          </Text>
        )}
      </Dialog.Body>
      <Dialog.Footer>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('form.cancel')}
        </Button>
        <Button type="button" onClick={() => void apply()}>
          {t('photo.crop.apply')}
        </Button>
      </Dialog.Footer>
    </>
  )
}
