import { Box, chakra, CloseButton, Dialog, Image, Portal, Text } from '@chakra-ui/react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StoredImage } from './StoredImage'

interface PhotoViewerProps {
  /** The stored photo, or null while only `previewUrl` is at hand. */
  photoId: string | null
  /** A photo that is chosen but not saved yet. */
  previewUrl?: string | null
  /** What the photo shows, as the title of the large view and its text. */
  label: string
  /** The small photo that opens the large view. */
  children: ReactNode
}

/** Opens a stored photo over the whole screen. */
export function PhotoViewer({ photoId, previewUrl, label, children }: PhotoViewerProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Dialog.Root size="full" open={open} onOpenChange={(details) => setOpen(details.open)}>
      <Dialog.Trigger asChild>
        <chakra.button
          type="button"
          display="block"
          width="full"
          cursor="zoom-in"
          borderRadius="l2"
          focusVisibleRing="outside"
          aria-label={t('photo.enlarge', { name: label })}
        >
          {children}
        </chakra.button>
      </Dialog.Trigger>
      {open && (
        <Portal>
          <Dialog.Backdrop bg="blackAlpha.900" />
          <Dialog.Positioner>
            <Dialog.Content bg="transparent" boxShadow="none" aria-label={label}>
              <Dialog.Body
                position="relative"
                h="100dvh"
                p="0"
                cursor="zoom-out"
                onClick={() => setOpen(false)}
              >
                <Box position="absolute" inset={{ base: '2', md: '12' }}>
                  {previewUrl ? (
                    <Image src={previewUrl} alt={label} objectFit="contain" boxSize="full" />
                  ) : (
                    photoId && (
                      <StoredImage
                        photoId={photoId}
                        sizes="100vw"
                        alt={label}
                        objectFit="contain"
                        fallback={<Text color="white">{t('photo.loadFailed')}</Text>}
                      />
                    )
                  )}
                </Box>
              </Dialog.Body>
              <Dialog.CloseTrigger asChild>
                <CloseButton
                  aria-label={t('photo.close')}
                  color="white"
                  _hover={{ bg: 'whiteAlpha.300' }}
                />
              </Dialog.CloseTrigger>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      )}
    </Dialog.Root>
  )
}
