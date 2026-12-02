import { Badge, Button, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuArchive, LuPencil, LuRefreshCw, LuTrash2 } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import { localDateKey } from '../../lib/period'
import { BicyclePhoto } from './BicyclePhoto'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

type Vehicle = NonNullable<NonNullable<GaragePageQuery$data['vehicles']['nodes']>[number]>

interface BicycleCardProps {
  bicycle: Vehicle
  photoVersion: number
  onEdit: () => void
  onDelete: () => void
}

export function BicycleCard({ bicycle, photoVersion, onEdit, onDelete }: BicycleCardProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const today = localDateKey(new Date())
  const deactivated =
    bicycle.deactivationDate != null && bicycle.deactivationDate <= today
  const name = bicycle.nickname || `${bicycle.brand} ${bicycle.model}`
  const SourceIcon = bicycle.source === 'STRAVA' ? LuRefreshCw : LuPencil

  return (
    <Grid
      as="article"
      gap="4"
      p="4"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
    >
      <BicyclePhoto
        uid={bicycle.uid}
        hasPhoto={bicycle.hasPhoto}
        name={name}
        photoVersion={photoVersion}
      />
      <Grid gap="3" templateColumns="minmax(0, 1fr) auto" alignItems="start">
        <Stack gap="1" minW="0">
          <Heading as="h3" size="lg" overflowWrap="anywhere">
            {name}
          </Heading>
          {bicycle.nickname && (
            <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
              {bicycle.brand} {bicycle.model}
            </Text>
          )}
        </Stack>
        <Stack gap="1" align="flex-end">
          <Text textStyle="kicker" color="fg.muted">
            {t('garage.distance.label')}
          </Text>
          <Flex align="baseline" gap="1" whiteSpace="nowrap">
            <Text as="span" textStyle="kpi" fontSize={{ base: '1.5rem', md: '2rem' }}>
              {format.number(bicycle.totalDistance, 1)}
            </Text>
            <Text as="span" color="fg.muted">
              {t('garage.distance.unit')}
            </Text>
          </Flex>
        </Stack>
      </Grid>
      <Flex wrap="wrap" align="center" gap="2">
        {deactivated && (
          <Badge variant="subtle" bg="bg.muted" color="fg.muted">
            <LuArchive aria-hidden />
            {t('garage.deactivatedOn', { date: format.date(bicycle.deactivationDate ?? '') })}
          </Badge>
        )}
        <TagChips tags={bicycle.tags} />
        <Badge variant="plain" px="2" borderWidth="1px" borderColor="border" color="fg.muted">
          <SourceIcon aria-hidden />
          {t(`sources.${bicycle.source}`, { defaultValue: bicycle.source })}
        </Badge>
      </Flex>
      <Text textStyle="sm" color="fg.muted">
        {bicycle.purchaseDate
          ? t('garage.purchaseDate', { date: format.date(bicycle.purchaseDate) })
          : t('garage.purchaseDateMissing')}
      </Text>
      <Flex gap="2" wrap="wrap">
        <Button size="sm" variant="outline" onClick={onEdit}>
          <LuPencil aria-hidden />
          {t('garage.actions.edit')}
        </Button>
        <Button size="sm" variant="outline" onClick={onDelete}>
          <LuTrash2 aria-hidden />
          {t('garage.actions.delete')}
        </Button>
      </Flex>
    </Grid>
  )
}
