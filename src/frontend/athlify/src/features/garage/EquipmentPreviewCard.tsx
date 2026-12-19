import {
  Badge,
  Box,
  Flex,
  Image,
  Link,
  Popover,
  Portal,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuWatch } from 'react-icons/lu'
import { Link as RouterLink } from 'react-router-dom'
import { photoFitOf, photoRatioOf } from './photoRatio'
import { statusStyle } from './maintenance'
import { useEquipmentPhotoUrl } from './useEquipmentPhotoUrl'
import { garageEquipmentPath, garageMaintenancePath } from '../../navigation/paths'
import { brandAndModel } from '../../lib/equipment'
import { useEquipmentPreview, type EquipmentPreview } from './useEquipmentPreview'

export type EquipmentKind = 'bike' | 'gadget'

interface EquipmentPreviewCardProps {
  equipmentId: string
  kind: EquipmentKind
  label: string
  /** A chip with the icon of the kind instead of an underlined name. */
  variant?: 'text' | 'chip'
  /** Dims the chip, for equipment or intervals that are out of service. */
  muted?: boolean
}

const CARD_WIDTH = '13.75rem'

const KindIcon = ({ kind }: { kind: EquipmentKind }) => {
  const { t } = useTranslation()
  const Icon = kind === 'bike' ? LuBike : LuWatch
  return <Icon role="img" aria-label={t(`equipmentCard.kind.${kind}`)} />
}

interface PhotoState {
  url: string | null
  markFailed: () => void
}

function Photo({ photo, kind, label }: { photo: PhotoState; kind: EquipmentKind; label: string }) {
  const { t } = useTranslation()
  const { url, markFailed } = photo
  return (
    <Box
      aspectRatio={photoRatioOf(kind)}
      bg="bg.muted"
      display="grid"
      placeItems="center"
      color="fg.muted"
      overflow="hidden"
    >
      {url ? (
        <Image
          src={url}
          alt={t('garage.photo.label', { name: label })}
          boxSize="full"
          objectFit={photoFitOf(photoRatioOf(kind))}
          onError={markFailed}
        />
      ) : (
        <Box aria-hidden fontSize="3xl" opacity="0.6" display="grid">
          {kind === 'bike' ? <LuBike /> : <LuWatch />}
        </Box>
      )}
    </Box>
  )
}

function NextMaintenanceBadge({
  preview,
  href,
  onNavigate,
}: {
  preview: EquipmentPreview
  href: string
  onNavigate: () => void
}) {
  const { t } = useTranslation()
  const next = preview.nextMaintenance
  if (!next) return null
  const { token } = statusStyle(next.status)
  const due = next.status === 'DUE'
  const text = due
    ? t('garage.status.DUE')
    : next.status === 'UNKNOWN'
      ? t('garage.status.UNKNOWN')
      : next.distanceLeft !== null
        ? t('equipmentCard.inDistance', { count: next.distanceLeft })
        : t('equipmentCard.inDays', { count: next.daysLeft ?? 0 })

  return (
    <Flex justify="space-between" align="center" gap="2" mt="2" textStyle="sm" color="fg.muted">
      <Text as="span" whiteSpace="nowrap">
        {t('equipmentCard.nextMaintenance')}
      </Text>
      <Badge asChild bg={`${token}.subtle`} color={`${token}.fg`} flexShrink="0">
        <RouterLink
          to={href}
          onClick={onNavigate}
          aria-label={t('equipmentCard.openMaintenance', { value: text })}
        >
          {text}
        </RouterLink>
      </Badge>
    </Flex>
  )
}

function CardContent({
  equipmentId,
  kind,
  label,
  preview,
  photo,
  onNavigate,
}: EquipmentPreviewCardProps & {
  preview: EquipmentPreview | null
  photo: PhotoState
  onNavigate: () => void
}) {
  const { t } = useTranslation()
  const title = preview ? (preview.nickname ?? brandAndModel(preview)) : label

  return (
    <>
      <Photo photo={photo} kind={kind} label={title} />
      <Stack gap="0" p="3">
        <Flex justify="space-between" align="center" gap="2">
          <Link asChild fontWeight="semibold" color="fg" minW="0" overflowWrap="anywhere">
            <RouterLink
              to={garageEquipmentPath(equipmentId)}
              onClick={onNavigate}
              aria-label={t('equipmentCard.openInGarage', { name: title })}
            >
              {title}
            </RouterLink>
          </Link>
          <Box color="fg.muted" flexShrink="0" display="grid">
            <KindIcon kind={kind} />
          </Box>
        </Flex>
        {preview && (
          <Text textStyle="sm" color="fg.muted" minH="1lh">
            {preview.nickname && brandAndModel(preview)}
          </Text>
        )}
        {preview && (
          <NextMaintenanceBadge
            preview={preview}
            href={garageMaintenancePath(equipmentId)}
            onNavigate={onNavigate}
          />
        )}
      </Stack>
    </>
  )
}

const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey

/**
 * Shows a bike or gadget name as a button that opens a small card with its photo, names, next
 * maintenance and links into the Garage. Data and photo load on the first open. The click is
 * handled natively on the button and does not bubble, because AG Grid starts a single-click edit
 * from the cell's own listener, which a React handler (delegated at the root) cannot stop. The
 * button stays out of the tab order inside a grid cell so that Enter and F2 keep opening the editor.
 */
export function EquipmentPreviewCard({
  equipmentId,
  kind,
  label,
  variant = 'text',
  muted,
}: EquipmentPreviewCardProps) {
  const { t } = useTranslation()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  const preview = useEquipmentPreview(equipmentId, opened)
  const photo = useEquipmentPhotoUrl(kind, preview?.uid, preview?.hasPhoto ?? false)
  const [inGridCell, setInGridCell] = useState(false)

  useEffect(() => {
    setInGridCell(trigger.current?.closest('[role="gridcell"]') != null)
  }, [])

  useEffect(() => {
    const element = trigger.current
    if (!element) return
    const toggle = (event: MouseEvent) => {
      event.stopPropagation()
      if (opensElsewhere(event)) return
      setOpened(true)
      setOpen((current) => !current)
    }
    const keepKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
    }
    element.addEventListener('click', toggle)
    element.addEventListener('keydown', keepKey)
    return () => {
      element.removeEventListener('click', toggle)
      element.removeEventListener('keydown', keepKey)
    }
  }, [])

  return (
    <Popover.Root
      open={open}
      onOpenChange={({ open: next }) => setOpen(next)}
      positioning={{ placement: 'bottom-start', gutter: 8 }}
      lazyMount
      unmountOnExit
    >
      <Popover.Trigger asChild>
        <chakra.button
          ref={trigger}
          type="button"
          tabIndex={inGridCell ? -1 : undefined}
          aria-haspopup="dialog"
          aria-label={t('equipmentCard.trigger', { name: label })}
          title={variant === 'chip' ? label : undefined}
          textAlign="start"
          cursor="pointer"
          {...(variant === 'chip'
            ? {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '1.5',
                maxW: 'full',
                px: '2',
                py: '0.5',
                borderWidth: '1px',
                borderColor: 'border',
                borderRadius: 'full',
                textStyle: 'xs',
                color: muted ? 'fg.muted' : 'fg',
                _hover: { borderColor: 'border.emphasized' },
              }
            : {
                color: 'fg',
                textDecoration: 'underline',
                textDecorationColor: 'border.emphasized',
                _hover: { textDecorationColor: 'currentColor' },
              })}
        >
          {variant === 'chip' && (
            <Box as="span" display="grid" flexShrink="0">
              {kind === 'bike' ? <LuBike aria-hidden /> : <LuWatch aria-hidden />}
            </Box>
          )}
          {variant === 'chip' ? (
            <Box as="span" minW="0" truncate>
              {label}
            </Box>
          ) : (
            label
          )}
        </chakra.button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <Popover.Content
            aria-label={label}
            width={`min(${CARD_WIDTH}, calc(100vw - 2rem))`}
            bg="bg.panel"
            borderWidth="1px"
            borderRadius="l3"
            overflow="hidden"
            _dark={{ shadow: 'none' }}
          >
            <CardContent
              equipmentId={equipmentId}
              kind={kind}
              label={label}
              preview={preview}
              photo={photo}
              onNavigate={() => setOpen(false)}
            />
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}
