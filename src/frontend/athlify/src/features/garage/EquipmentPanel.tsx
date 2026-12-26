import { Box, Flex, Grid, Heading, Stack, Text, chakra } from '@chakra-ui/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PhotoViewer } from '../../components/photo/PhotoViewer'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { brandAndModel, equipmentLabel, isDeactivated } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import { ActionsMenu } from './ActionsMenu'
import { EquipmentPhotoFrame } from './EquipmentPhotoFrame'
import { DeactivatedBadge } from './DeactivatedBadge'
import { formatDuration } from '../activities/activityFormatting'
import { ageText } from './equipmentAge'
import { EquipmentStatusBadge } from './EquipmentStatusBadge'
import { kindOf, type EquipmentItem } from './garageTypes'

interface EquipmentPanelProps {
  item: EquipmentItem
  /** The page was linked to the maintenance of the item, so the heading does not scroll. */
  keepScroll: boolean
  busy: boolean
  onEdit: () => void
  onTakeOutOfService: () => void
  onDelete: () => void
}

function HeroPhoto({ item }: { item: EquipmentItem }) {
  const { t } = useTranslation()
  const label = t('garage.photo.label', { name: equipmentLabel(item) })
  const frame = (
    <EquipmentPhotoFrame
      kind={kindOf(item)}
      photoId={item.photoId}
      sizes="(min-width: 80em) 29rem, (min-width: 48em) 36vw, calc(100vw - 2rem)"
      alt={label}
    />
  )

  return item.photoId ? (
    <PhotoViewer photoId={item.photoId} label={label}>
      {frame}
    </PhotoViewer>
  ) : (
    frame
  )
}

function Figure({ children }: { children: ReactNode }) {
  return (
    <Text as="span" textStyle="kpi" fontSize="1.5rem">
      {children}
    </Text>
  )
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap="1">
      <chakra.dt textStyle="sm" color="fg.muted">
        {label}
      </chakra.dt>
      <chakra.dd>{children}</chakra.dd>
    </Stack>
  )
}

export function EquipmentPanel({
  item,
  keepScroll,
  busy,
  onEdit,
  onTakeOutOfService,
  onDelete,
}: EquipmentPanelProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const scrollKept = useRef(keepScroll)
  const today = localDateKey(new Date())
  const name = equipmentLabel(item)
  const facts = [
    item.purchaseDate
      ? t('garage.showroom.purchased', { date: format.date(item.purchaseDate) })
      : null,
    item.price == null ? null : t('garage.showroom.price', { price: format.number(item.price, 2) }),
  ].filter((fact) => fact !== null)

  useEffect(() => {
    scrollKept.current = keepScroll
  }, [keepScroll])

  useEffect(() => {
    if (!scrollKept.current) window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [item.id])

  return (
    <Grid templateColumns={{ base: 'minmax(0, 1fr)', md: '2fr 3fr' }} gap="6" alignItems="start">
      <HeroPhoto item={item} />
      <Stack gap="4" minW="0">
        <Flex justify="space-between" align="flex-start" gap="3">
          <Box minW="0">
            <Heading
              ref={headingRef}
              as="h3"
              tabIndex={-1}
              fontSize={{ base: '2rem', md: '2.5rem' }}
              lineHeight="1.1"
              overflowWrap="anywhere"
              scrollMarginTop="20"
            >
              {name}
            </Heading>
            <Text color="fg.muted" minH="1lh">
              {item.nickname && brandAndModel(item)}
            </Text>
          </Box>
          <ActionsMenu
            name={name}
            disabled={busy}
            onEdit={onEdit}
            onTakeOutOfService={isDeactivated(item, today) ? undefined : onTakeOutOfService}
            onDelete={onDelete}
          />
        </Flex>
        <DeactivatedBadge date={item.deactivationDate} />
        <Flex as="dl" wrap="wrap" gap="8">
          <Stat label={t('garage.showroom.distance')}>
            <Figure>
              {format.number(item.totalDistance, 1)} {t('garage.distance.unit')}
            </Figure>
          </Stat>
          <Stat label={t('garage.showroom.time')}>
            <Figure>{formatDuration(item.totalTime)}</Figure>
          </Stat>
          <Stat label={t('garage.showroom.age.label')}>
            <Figure>
              {item.purchaseDate
                ? ageText(item.purchaseDate, today, t)
                : t('garage.showroom.age.unknown')}
            </Figure>
          </Stat>
          <Stat label={t('garage.showroom.maintenance')}>
            {item.maintenanceCycles.some((cycle) => cycle.status !== 'INACTIVE') ? (
              <EquipmentStatusBadge cycles={item.maintenanceCycles} />
            ) : (
              '—'
            )}
          </Stat>
        </Flex>
        {item.tags.length > 0 && (
          <Flex wrap="wrap" gap="1">
            <TagChips tags={item.tags} />
          </Flex>
        )}
        {facts.length > 0 && (
          <Text textStyle="sm" color="fg.muted">
            {facts.join(' · ')}
          </Text>
        )}
        {item.description && (
          <Text textStyle="sm" whiteSpace="pre-line" overflowWrap="anywhere">
            {item.description}
          </Text>
        )}
      </Stack>
    </Grid>
  )
}
