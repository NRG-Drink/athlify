import { Badge, Button, Collapsible, Flex, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuArchive, LuChevronRight, LuPencil, LuRefreshCw, LuTrash2 } from 'react-icons/lu'
import { useFormat } from '../../i18n/useFormat'
import { isDeactivated } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'

export function DeactivatedBadge({ date }: { date: string | null | undefined }) {
  const { t } = useTranslation()
  const format = useFormat()
  if (!date || !isDeactivated({ deactivationDate: date }, localDateKey(new Date()))) return null

  return (
    <Badge variant="subtle" bg="bg.muted" color="fg.muted">
      <LuArchive aria-hidden />
      {t('garage.deactivatedOn', { date: format.date(date) })}
    </Badge>
  )
}

export function SourceBadge({ source }: { source: string }) {
  const { t } = useTranslation()
  const SourceIcon = source === 'STRAVA' ? LuRefreshCw : LuPencil

  return (
    <Badge variant="plain" px="2" borderWidth="1px" borderColor="border" color="fg.muted">
      <SourceIcon aria-hidden />
      {t(`sources.${source}`, { defaultValue: source })}
    </Badge>
  )
}

interface EquipmentDetailsProps {
  price: number | null | undefined
  description: string | null | undefined
  /** Only where the purchase date is not shown outside the fold. */
  purchaseDate?: string | null
}

export function EquipmentDetails({ price, description, purchaseDate }: EquipmentDetailsProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const entries = [
    { key: 'purchaseDate', value: purchaseDate ? format.date(purchaseDate) : null },
    { key: 'price', value: price == null ? null : format.number(price, 2) },
    { key: 'description', value: description || null },
  ].filter((entry) => entry.value !== null)
  if (entries.length === 0) return null

  return (
    <Collapsible.Root>
      <Collapsible.Trigger asChild>
        <Button size="sm" variant="ghost" px="0">
          <Collapsible.Indicator
            transition="transform 0.15s"
            _open={{ transform: 'rotate(90deg)' }}
            _motionReduce={{ transition: 'none' }}
          >
            <LuChevronRight aria-hidden />
          </Collapsible.Indicator>
          {t('garage.details.toggle')}
        </Button>
      </Collapsible.Trigger>
      <Collapsible.Content>
        <Stack as="dl" gap="2" pt="2">
          {entries.map((entry) => (
            <Stack key={entry.key} gap="1">
              <Text as="dt" textStyle="sm" color="fg.muted">
                {t(`garage.fields.${entry.key}`)}
              </Text>
              <Text as="dd" maxW="65ch" whiteSpace="pre-line" overflowWrap="anywhere">
                {entry.value}
              </Text>
            </Stack>
          ))}
        </Stack>
      </Collapsible.Content>
    </Collapsible.Root>
  )
}

interface EquipmentActionsProps {
  name: string
  onEdit: () => void
  onDelete: () => void
}

export function EquipmentActions({ name, onEdit, onDelete }: EquipmentActionsProps) {
  const { t } = useTranslation()

  return (
    <Flex gap="2" wrap="wrap">
      <Button
        size="sm"
        variant="outline"
        aria-label={t('garage.actions.editNamed', { name })}
        onClick={onEdit}
      >
        <LuPencil aria-hidden />
        {t('garage.actions.edit')}
      </Button>
      <Button
        size="sm"
        variant="outline"
        aria-label={t('garage.actions.deleteNamed', { name })}
        onClick={onDelete}
      >
        <LuTrash2 aria-hidden />
        {t('garage.actions.delete')}
      </Button>
    </Flex>
  )
}
